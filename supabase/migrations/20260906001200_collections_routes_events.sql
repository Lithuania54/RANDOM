-- Stage 11: authored collections, routes, and verified event foundations.
-- This migration deliberately extends the Stage 5 relations rather than creating
-- parallel product tables.  Browser mutations go through narrow, idempotent RPCs.

create or replace function private.stage11_visible_place(p_place_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.places
    where id = p_place_id
      and publication_state = 'published'
      and moderation_state = 'approved'
      and verification_status = 'verified'
      and operating_status <> 'permanently_closed'
  );
$$;

create or replace function private.stage11_vilnius_point(p_location extensions.geography)
returns boolean
language sql immutable
set search_path = ''
as $$
  select p_location is not null
    and extensions.st_srid(p_location::extensions.geometry) = 4326
    and extensions.st_x(p_location::extensions.geometry) between 25.0 and 25.5
    and extensions.st_y(p_location::extensions.geometry) between 54.55 and 54.85;
$$;

revoke all on function private.stage11_visible_place(uuid),
  private.stage11_vilnius_point(extensions.geography) from public, anon, authenticated;
grant execute on function private.stage11_visible_place(uuid),
  private.stage11_vilnius_point(extensions.geography),
  private.community_https_url_valid(text) to service_role;

-- Collections: product editorial collections are ownerless; member collections
-- always have an owner.  Slugs are permanent public identifiers.
update public.collections set visibility = 'private' where visibility = 'unlisted';
alter table public.collections alter column owner_id drop not null;
alter table public.collections add column provenance_kind text not null default 'member'
  check (provenance_kind in ('editorial', 'member'));
alter table public.collections add column curator_label text;
alter table public.collections add column revision integer not null default 1 check (revision > 0);
alter table public.collections drop constraint if exists collections_visibility_check;
alter table public.collections add constraint collections_visibility_check check (visibility in ('private', 'public'));
alter table public.collections drop constraint if exists collections_owner_id_slug_key;
alter table public.collections add constraint collections_slug_key unique (slug);
alter table public.collections add constraint collections_provenance_owner_check check (
  (provenance_kind = 'editorial' and owner_id is null)
  or (provenance_kind = 'member' and owner_id is not null)
);
alter table public.collections add constraint collections_cover_treatment_check check (
  cover_treatment is null or cover_treatment in ('paper', 'atlas', 'night', 'warm')
);
alter table public.collections add constraint collections_description_check check (char_length(description) <= 1200);
alter table public.collections add constraint collections_curator_label_check check (
  (provenance_kind='editorial' and char_length(btrim(coalesce(curator_label,''))) between 2 and 120)
  or (provenance_kind='member' and (curator_label is null or char_length(btrim(curator_label)) between 2 and 120))
);
alter table public.collection_places alter column contributor_id drop not null;

create table private.collection_operations (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  operation_id uuid not null,
  command text not null,
  payload jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (owner_id, operation_id),
  check (jsonb_typeof(payload) = 'object')
);
revoke all on private.collection_operations from public, anon, authenticated;
grant all on private.collection_operations to service_role;
alter table private.collection_operations enable row level security;

drop policy if exists collections_owner_insert on public.collections;
drop policy if exists collections_owner_update on public.collections;
drop policy if exists collections_owner_delete on public.collections;
drop policy if exists collection_places_owner_insert on public.collection_places;
drop policy if exists collection_places_owner_update on public.collection_places;
drop policy if exists collection_places_owner_delete on public.collection_places;
drop policy if exists collections_visible_or_owned_read on public.collections;
drop policy if exists collection_places_visible_or_owned_read on public.collection_places;
create policy collections_visible_or_owned_read on public.collections for select to anon, authenticated using (
  (visibility = 'public' and status = 'active')
  or (provenance_kind = 'member' and owner_id = (select auth.uid()))
);
create policy collection_places_visible_or_owned_read on public.collection_places for select to anon, authenticated using (
  exists (select 1 from public.collections c where c.id = collection_id
    and ((c.visibility = 'public' and c.status = 'active')
      or (c.provenance_kind = 'member' and c.owner_id = (select auth.uid()))))
);
revoke insert, update, delete on public.collections, public.collection_places from authenticated;

create or replace function private.stage11_slug(p_title text, p_id uuid)
returns text language sql immutable set search_path = '' as $$
  select left(coalesce(nullif(trim(both '-' from regexp_replace(lower(regexp_replace(coalesce(p_title,''), '[^a-zA-Z0-9]+', '-', 'g')), '-+', '-', 'g')), ''), 'collection'), 52)
    || '-' || replace(left(p_id::text, 8), '-', '');
$$;

create or replace function private.stage11_collection_slug_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.slug <> old.slug or new.provenance_kind <> old.provenance_kind or new.owner_id is distinct from old.owner_id then
    raise exception 'Collection identity is immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists collections_stage11_immutable on public.collections;
create trigger collections_stage11_immutable before update on public.collections
  for each row execute function private.stage11_collection_slug_immutable();

create or replace function public.collection_command(p_operation_id uuid, p_command text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid(); v_prior private.collection_operations%rowtype;
  v_collection public.collections%rowtype; v_id uuid; v_title text; v_visibility text;
  v_place_ids jsonb; v_place_id uuid; v_result jsonb; v_position integer := 0;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_operation_id is null or p_command not in ('create','metadata','add','remove','reorder','archive')
    or jsonb_typeof(p_payload) <> 'object' then raise exception 'Invalid collection command' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text, 11));
  select * into v_prior from private.collection_operations where owner_id=v_actor and operation_id=p_operation_id;
  if found then
    if v_prior.command <> p_command or v_prior.payload <> p_payload then raise exception 'Operation ID already used for a different intent' using errcode='22023'; end if;
    return v_prior.result || jsonb_build_object('duplicate',true);
  end if;
  if p_command = 'create' then
    v_title := nullif(btrim(p_payload->>'title'),''); v_visibility := coalesce(p_payload->>'visibility','private'); v_id := gen_random_uuid();
    if v_title is null or char_length(v_title) not between 2 and 140 or v_visibility not in ('private','public') then raise exception 'Invalid collection payload' using errcode='22023'; end if;
    insert into public.collections(id,owner_id,provenance_kind,title,slug,description,cover_treatment,visibility,status,revision)
    values(v_id,v_actor,'member',v_title,private.stage11_slug(v_title,v_id),coalesce(p_payload->>'description',''),nullif(p_payload->>'cover_treatment',''),v_visibility,'active',1)
    returning * into v_collection;
  else
    if (p_payload->>'collection_id') !~ '^[0-9a-fA-F-]{36}$' then raise exception 'Invalid collection target' using errcode='22023'; end if;
    select * into v_collection from public.collections where id=(p_payload->>'collection_id')::uuid and owner_id=v_actor and provenance_kind='member' for update;
    if not found or v_collection.status <> 'active' then raise exception 'Collection unavailable' using errcode='P0002'; end if;
    if coalesce((p_payload->>'expected_revision')::integer,-1) <> v_collection.revision then raise exception 'Collection has changed' using errcode='40001'; end if;
    if p_command = 'metadata' then
      v_title := nullif(btrim(p_payload->>'title'),''); v_visibility:=p_payload->>'visibility';
      if v_title is null or char_length(v_title) not between 2 and 140 or v_visibility not in ('private','public') then raise exception 'Invalid collection metadata' using errcode='22023'; end if;
      update public.collections set title=v_title,description=coalesce(p_payload->>'description',''),cover_treatment=nullif(p_payload->>'cover_treatment',''),visibility=v_visibility,revision=revision+1,updated_at=clock_timestamp() where id=v_collection.id returning * into v_collection;
    elsif p_command = 'add' then
      v_place_id := nullif(p_payload->>'place_id','')::uuid;
      if v_place_id is null and nullif(p_payload->>'place_key','') is not null then select id into v_place_id from public.places where stable_key=p_payload->>'place_key'; end if;
      if not private.stage11_visible_place(v_place_id) then raise exception 'Place unavailable' using errcode='P0002'; end if;
      if char_length(coalesce(p_payload->>'note','')) > 500 then raise exception 'Collection note is too long' using errcode='22023'; end if;
      if exists(select 1 from public.collection_places where collection_id=v_collection.id and place_id=v_place_id) then raise exception 'Place already present' using errcode='22023'; end if;
      if (select count(*) from public.collection_places where collection_id=v_collection.id) >= 100 then raise exception 'Collection item limit reached' using errcode='22023'; end if;
      select coalesce(max(position),-1)+1 into v_position from public.collection_places where collection_id=v_collection.id;
      insert into public.collection_places(collection_id,place_id,position,contributor_id,note) values(v_collection.id,v_place_id,v_position,v_actor,nullif(p_payload->>'note',''));
      update public.collections set revision=revision+1,updated_at=clock_timestamp() where id=v_collection.id returning * into v_collection;
    elsif p_command = 'remove' then
      delete from public.collection_places where collection_id=v_collection.id and place_id=(p_payload->>'place_id')::uuid;
      if not found then raise exception 'Place is not in collection' using errcode='P0002'; end if;
      update public.collection_places set position=position+10000 where collection_id=v_collection.id;
      with numbered as (select place_id,row_number() over(order by position)-1 as position from public.collection_places where collection_id=v_collection.id)
      update public.collection_places cp set position=numbered.position from numbered where cp.collection_id=v_collection.id and cp.place_id=numbered.place_id;
      update public.collections set revision=revision+1,updated_at=clock_timestamp() where id=v_collection.id returning * into v_collection;
    elsif p_command = 'reorder' then
      v_place_ids:=p_payload->'place_ids';
      if v_place_ids is null and jsonb_typeof(p_payload->'place_keys')='array' then select jsonb_agg(id order by array_position(array(select jsonb_array_elements_text(p_payload->'place_keys')),stable_key)) into v_place_ids from public.places where stable_key = any(array(select jsonb_array_elements_text(p_payload->'place_keys'))); end if;
      if jsonb_typeof(v_place_ids) <> 'array' or exists(select 1 from jsonb_array_elements_text(v_place_ids) x group by x having count(*)>1)
        or (select count(*) from public.collection_places where collection_id=v_collection.id) <> jsonb_array_length(v_place_ids)
        or exists(select 1 from public.collection_places cp where cp.collection_id=v_collection.id and not exists(select 1 from jsonb_array_elements_text(v_place_ids) x where x::uuid=cp.place_id)) then raise exception 'Reorder requires exact membership' using errcode='22023'; end if;
      update public.collection_places set position=position+10000 where collection_id=v_collection.id;
      with ordered as (select x::uuid place_id,ordinality-1 position from jsonb_array_elements_text(v_place_ids) with ordinality as t(x, ordinality))
      update public.collection_places cp set position=ordered.position from ordered where cp.collection_id=v_collection.id and cp.place_id=ordered.place_id;
      update public.collections set revision=revision+1,updated_at=clock_timestamp() where id=v_collection.id returning * into v_collection;
    else
      update public.collections set status='archived',revision=revision+1,updated_at=clock_timestamp() where id=v_collection.id returning * into v_collection;
    end if;
  end if;
  v_result:=jsonb_build_object('id',v_collection.id,'slug',v_collection.slug,'revision',v_collection.revision,'status',v_collection.status,'duplicate',false);
  insert into private.collection_operations(owner_id,operation_id,command,payload,result) values(v_actor,p_operation_id,p_command,p_payload,v_result);
  return v_result;
end;
$$;
revoke all on function public.collection_command(uuid,text,jsonb) from public, anon;
grant execute on function public.collection_command(uuid,text,jsonb) to authenticated, service_role;

create or replace function public.collection_read(p_view text, p_id uuid default null, p_slug text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_collection public.collections%rowtype;
begin
  if p_view not in ('detail','mine','public','places') or (p_id is not null and p_slug is not null) then raise exception 'Invalid collection read' using errcode='22023'; end if;
  if p_view='places' then
    return coalesce((select jsonb_agg(jsonb_build_object('id',id,'stable_key',stable_key,'slug',slug,'name',canonical_name,'neighborhood',neighborhood,'category',category) order by canonical_name) from public.places p where private.stage11_visible_place(p.id)),'[]'::jsonb);
  end if;
  if p_view='mine' then
    if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
    return coalesce((select jsonb_agg(jsonb_build_object('id',id,'slug',slug,'title',title,'description',description,'cover_treatment',cover_treatment,'visibility',visibility,'status',status,'revision',revision,'place_count',(select count(*) from public.collection_places cp where cp.collection_id=c.id)) order by updated_at desc) from public.collections c where c.provenance_kind='member' and c.owner_id=auth.uid()),'[]'::jsonb);
  end if;
  if p_view='public' then
    return coalesce((select jsonb_agg(jsonb_build_object('id',id,'slug',slug,'title',title,'description',description,'cover_treatment',cover_treatment,'curator_label',coalesce(curator_label,(select display_name from public.profiles where id=c.owner_id)),'place_count',(select count(*) from public.collection_places cp where cp.collection_id=c.id)) order by updated_at desc) from public.collections c where c.visibility='public' and c.status='active'),'[]'::jsonb);
  end if;
  if p_id is null and p_slug is null then raise exception 'Collection target required' using errcode='22023'; end if;
  select * into v_collection from public.collections c where (c.id=p_id or c.slug=p_slug) and ((c.visibility='public' and c.status='active') or (c.provenance_kind='member' and c.owner_id=auth.uid()));
  if not found then return null; end if;
  return jsonb_build_object('id',v_collection.id,'slug',v_collection.slug,'title',v_collection.title,'description',v_collection.description,'cover_treatment',v_collection.cover_treatment,'visibility',v_collection.visibility,'status',v_collection.status,'provenance_kind',v_collection.provenance_kind,'curator_label',coalesce(v_collection.curator_label,(select display_name from public.profiles where id=v_collection.owner_id)),'is_owner',coalesce(v_collection.provenance_kind='member' and v_collection.owner_id=auth.uid(),false),'revision',v_collection.revision,'places',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'stable_key',p.stable_key,'slug',p.slug,'name',p.canonical_name,'summary',p.editorial_summary,'position',cp.position,'note',cp.note) order by cp.position) from public.collection_places cp join public.places p on p.id=cp.place_id where cp.collection_id=v_collection.id and private.stage11_visible_place(p.id)),'[]'::jsonb));
end;
$$;
revoke all on function public.collection_read(text,uuid,text) from public;
grant execute on function public.collection_read(text,uuid,text) to anon, authenticated, service_role;

-- Routes keep authored geography separate from navigation.  A linked canonical place
-- supplies its coordinate; unlinked points require a bounded Vilnius coordinate.
update public.routes set visibility='private' where visibility='unlisted';
alter table public.routes add column provenance_kind text not null default 'member' check (provenance_kind in ('editorial','member'));
alter table public.routes add column curator_label text;
alter table public.routes add column revision integer not null default 1 check (revision > 0);
alter table public.routes add column estimate_note text;
alter table public.routes drop constraint if exists routes_visibility_check;
alter table public.routes add constraint routes_visibility_check check (visibility in ('private','public'));
alter table public.routes add constraint routes_provenance_owner_check check ((provenance_kind='editorial' and owner_id is null) or (provenance_kind='member' and owner_id is not null));
alter table public.routes add constraint routes_estimate_note_check check ((expected_duration_minutes is null and expected_distance_m is null) or char_length(btrim(coalesce(estimate_note,''))) between 8 and 500);
alter table public.routes add constraint routes_curator_label_check check (
  (provenance_kind='editorial' and char_length(btrim(coalesce(curator_label,''))) between 2 and 120)
  or (provenance_kind='member' and (curator_label is null or char_length(btrim(curator_label)) between 2 and 120))
);
alter table public.route_points alter column location drop not null;
alter table public.route_points add column label text;
alter table public.route_points drop constraint if exists route_points_location_or_place_check;
alter table public.route_points add constraint route_points_location_or_place_check check (
  (place_id is not null and location is null and label is null)
  or (place_id is null and location is not null and char_length(btrim(coalesce(label,''))) between 2 and 140)
);

create table private.route_operations (
  owner_id uuid not null references public.profiles(id) on delete cascade, operation_id uuid not null,
  command text not null, payload jsonb not null, result jsonb not null, created_at timestamptz not null default clock_timestamp(),
  primary key(owner_id,operation_id), check(jsonb_typeof(payload)='object')
);
revoke all on private.route_operations from public, anon, authenticated;
grant all on private.route_operations to service_role;
alter table private.route_operations enable row level security;

drop policy if exists routes_owner_insert on public.routes; drop policy if exists routes_owner_update on public.routes; drop policy if exists routes_owner_delete on public.routes;
drop policy if exists route_points_owner_insert on public.route_points; drop policy if exists route_points_owner_update on public.route_points; drop policy if exists route_points_owner_delete on public.route_points;
drop policy if exists routes_public_or_owned_read on public.routes; drop policy if exists route_points_visible_or_owned_read on public.route_points;
create policy routes_public_or_owned_read on public.routes for select to anon, authenticated using ((visibility='public' and status='published' and moderation_state='approved') or (provenance_kind='member' and owner_id=(select auth.uid())));
create policy route_points_visible_or_owned_read on public.route_points for select to anon, authenticated using (exists(select 1 from public.routes r where r.id=route_id and ((r.visibility='public' and r.status='published' and r.moderation_state='approved') or (r.provenance_kind='member' and r.owner_id=(select auth.uid())))));
revoke insert, update, delete on public.routes, public.route_points from authenticated;

create or replace function private.stage11_route_slug_immutable()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.slug<>old.slug or new.provenance_kind<>old.provenance_kind or new.owner_id is distinct from old.owner_id then raise exception 'Route identity is immutable' using errcode='42501'; end if;
  if old.provenance_kind='member' and (new.visibility<>'private' or new.status<>'draft') then raise exception 'Member routes remain private drafts in Stage 11' using errcode='42501'; end if;
  return new;
end; $$;
drop trigger if exists routes_stage11_immutable on public.routes; create trigger routes_stage11_immutable before update on public.routes for each row execute function private.stage11_route_slug_immutable();

create or replace function private.stage11_route_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_table_name='route_points' then
    if new.place_id is not null and not private.stage11_visible_place(new.place_id) then raise exception 'Route place unavailable' using errcode='P0002'; end if;
    if new.place_id is null and not private.stage11_vilnius_point(new.location) then raise exception 'Geographic stop must be in Vilnius' using errcode='22023'; end if;
  elsif new.path is not null and (extensions.st_npoints(new.path) < 2 or extensions.st_npoints(new.path)>500 or extensions.st_srid(new.path)<>4326 or not extensions.st_contains(extensions.st_makeenvelope(25.0,54.55,25.5,54.85,4326),new.path)) then
    raise exception 'Authored route path must stay in the bounded Vilnius envelope' using errcode='22023';
  end if;
  return new;
end;
$$;
drop trigger if exists stage11_route_guard on public.routes; create trigger stage11_route_guard before insert or update on public.routes for each row execute function private.stage11_route_guard();
drop trigger if exists stage11_route_points_guard on public.route_points; create trigger stage11_route_points_guard before insert or update on public.route_points for each row execute function private.stage11_route_guard();

create or replace function public.route_command(p_operation_id uuid,p_command text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_actor uuid:=auth.uid(); v_prior private.route_operations%rowtype; v_route public.routes%rowtype; v_id uuid; v_result jsonb; v_position integer; v_location extensions.geography; v_place uuid;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_operation_id is null or p_command not in ('create','metadata','path','point_add','point_remove','point_reorder','archive') or jsonb_typeof(p_payload)<>'object' then raise exception 'Invalid route command' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text,12)); select * into v_prior from private.route_operations where owner_id=v_actor and operation_id=p_operation_id;
  if found then if v_prior.command<>p_command or v_prior.payload<>p_payload then raise exception 'Operation ID already used for a different intent' using errcode='22023'; end if; return v_prior.result || jsonb_build_object('duplicate',true); end if;
  if p_command='create' then
    v_id:=gen_random_uuid();
    if nullif(btrim(p_payload->>'title'),'') is null or coalesce(p_payload->>'mode','') not in ('walk','bike','mixed') then raise exception 'Invalid route payload' using errcode='22023'; end if;
    insert into public.routes(id,owner_id,provenance_kind,title,slug,summary,mode,visibility,status,moderation_state,revision) values(v_id,v_actor,'member',btrim(p_payload->>'title'),private.stage11_slug(p_payload->>'title',v_id),coalesce(p_payload->>'summary','A private authored route.'),p_payload->>'mode','private','draft','pending',1) returning * into v_route;
  else
    select * into v_route from public.routes where id=(p_payload->>'route_id')::uuid and owner_id=v_actor and provenance_kind='member' for update;
    if not found or v_route.status<>'draft' then raise exception 'Route unavailable' using errcode='P0002'; end if;
    if coalesce((p_payload->>'expected_revision')::integer,-1)<>v_route.revision then raise exception 'Route has changed' using errcode='40001'; end if;
    if p_command='metadata' then update public.routes set title=coalesce(nullif(btrim(p_payload->>'title'),''),title),summary=coalesce(nullif(btrim(p_payload->>'summary'),''),summary),mode=coalesce(nullif(p_payload->>'mode',''),mode),expected_duration_minutes=nullif(p_payload->>'expected_duration_minutes','')::integer,expected_distance_m=nullif(p_payload->>'expected_distance_m','')::integer,estimate_note=nullif(p_payload->>'estimate_note',''),revision=revision+1,updated_at=clock_timestamp() where id=v_route.id returning * into v_route;
    elsif p_command='path' then
      if p_payload->'path_coordinates' = 'null'::jsonb then
        update public.routes set path=null,revision=revision+1,updated_at=clock_timestamp() where id=v_route.id returning * into v_route;
      elsif not (p_payload ? 'path_coordinates') or jsonb_typeof(p_payload->'path_coordinates') <> 'array' or jsonb_array_length(p_payload->'path_coordinates') not between 2 and 500
        or exists(select 1 from jsonb_array_elements(p_payload->'path_coordinates') point where jsonb_typeof(point) <> 'array' or jsonb_array_length(point) <> 2 or jsonb_typeof(point->0) <> 'number' or jsonb_typeof(point->1) <> 'number' or (point->>0)::float8 not between 25.0 and 25.5 or (point->>1)::float8 not between 54.55 and 54.85) then
        raise exception 'Invalid authored route path' using errcode='22023';
      else
        update public.routes set path=(select extensions.st_makeline(array_agg(extensions.st_setsrid(extensions.st_makepoint((point->>0)::float8,(point->>1)::float8),4326) order by ordinality)) from jsonb_array_elements(p_payload->'path_coordinates') with ordinality as points(point,ordinality)),revision=revision+1,updated_at=clock_timestamp() where id=v_route.id returning * into v_route;
      end if;
    elsif p_command='point_add' then
      v_place:=nullif(p_payload->>'place_id','')::uuid;
      if v_place is null and nullif(p_payload->>'place_key','') is not null then select id into v_place from public.places where stable_key=p_payload->>'place_key'; end if;
      if v_place is null then v_location:=extensions.st_setsrid(extensions.st_makepoint((p_payload->>'longitude')::float8,(p_payload->>'latitude')::float8),4326)::extensions.geography; else v_location:=null; end if;
      if (select count(*) from public.route_points where route_id=v_route.id) >= 100 then raise exception 'Route point limit reached' using errcode='22023'; end if;
      select coalesce(max(position),-1)+1 into v_position from public.route_points where route_id=v_route.id;
      insert into public.route_points(route_id,position,place_id,location,label,stop_note,dwell_minutes) values(v_route.id,v_position,v_place,v_location,case when v_place is null then nullif(btrim(p_payload->>'label'),'') else null end,nullif(p_payload->>'stop_note',''),nullif(p_payload->>'dwell_minutes','')::integer);
      update public.routes set revision=revision+1,updated_at=clock_timestamp() where id=v_route.id returning * into v_route;
    elsif p_command='point_remove' then
      delete from public.route_points where route_id=v_route.id and id=(p_payload->>'point_id')::uuid;
      if not found then raise exception 'Route point unavailable' using errcode='P0002'; end if;
      update public.route_points set position=position+10000 where route_id=v_route.id;
      with numbered as (select id,row_number() over(order by position)-1 as position from public.route_points where route_id=v_route.id)
      update public.route_points rp set position=numbered.position from numbered where rp.route_id=v_route.id and rp.id=numbered.id;
      update public.routes set revision=revision+1,updated_at=clock_timestamp() where id=v_route.id returning * into v_route;
    elsif p_command='point_reorder' then
      if jsonb_typeof(p_payload->'point_ids')<>'array' or (select count(*) from public.route_points where route_id=v_route.id)<>jsonb_array_length(p_payload->'point_ids') then raise exception 'Reorder requires exact membership' using errcode='22023'; end if;
      if exists(select 1 from jsonb_array_elements_text(p_payload->'point_ids') x group by x having count(*)>1) then raise exception 'Reorder requires exact membership' using errcode='22023'; end if;
      update public.route_points set position=position+10000 where route_id=v_route.id;
      with ordered as (select x::uuid id,ordinality-1 position from jsonb_array_elements_text(p_payload->'point_ids') with ordinality as t(x,ordinality)) update public.route_points rp set position=ordered.position from ordered where rp.route_id=v_route.id and rp.id=ordered.id;
      if (select count(*) from public.route_points rp where rp.route_id=v_route.id and not exists(select 1 from jsonb_array_elements_text(p_payload->'point_ids') x where x::uuid=rp.id))>0 then raise exception 'Reorder requires exact membership' using errcode='22023'; end if;
      update public.routes set revision=revision+1,updated_at=clock_timestamp() where id=v_route.id returning * into v_route;
    else update public.routes set status='archived',revision=revision+1,updated_at=clock_timestamp() where id=v_route.id returning * into v_route; end if;
  end if;
  v_result:=jsonb_build_object('id',v_route.id,'slug',v_route.slug,'revision',v_route.revision,'status',v_route.status,'duplicate',false); insert into private.route_operations(owner_id,operation_id,command,payload,result)values(v_actor,p_operation_id,p_command,p_payload,v_result); return v_result;
end;
$$;
revoke all on function public.route_command(uuid,text,jsonb) from public,anon; grant execute on function public.route_command(uuid,text,jsonb) to authenticated,service_role;

create or replace function public.route_read(p_id uuid default null, p_slug text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_route public.routes%rowtype;
begin
  if p_id is null and p_slug is null or (p_id is not null and p_slug is not null) then raise exception 'Route target required' using errcode='22023'; end if;
  select * into v_route from public.routes r where (r.id=p_id or r.slug=p_slug) and ((r.visibility='public' and r.status='published' and r.moderation_state='approved') or (r.provenance_kind='member' and r.owner_id=auth.uid()));
  if not found then return null; end if;
  return jsonb_build_object('id',v_route.id,'slug',v_route.slug,'title',v_route.title,'summary',v_route.summary,'mode',v_route.mode,'expected_duration_minutes',v_route.expected_duration_minutes,'expected_distance_m',v_route.expected_distance_m,'estimate_note',v_route.estimate_note,'path',case when v_route.path is null then null else extensions.st_asgeojson(v_route.path)::jsonb end,'path_semantics',case when v_route.path is null then 'story_connector' else 'authored_path' end,'geometry_length_m',case when v_route.path is null then null else extensions.st_length(v_route.path::extensions.geography) end,'provenance_kind',v_route.provenance_kind,'curator_label',coalesce(v_route.curator_label,(select display_name from public.profiles where id=v_route.owner_id)),'revision',v_route.revision,'points',coalesce((select jsonb_agg(jsonb_build_object('id',rp.id,'position',rp.position,'place_id',rp.place_id,'place_key',p.stable_key,'place_slug',p.slug,'place_name',coalesce(p.canonical_name,rp.label),'stop_note',rp.stop_note,'dwell_minutes',rp.dwell_minutes,'longitude',case when rp.place_id is null then extensions.st_x(rp.location::extensions.geometry) else extensions.st_x(p.location::extensions.geometry) end,'latitude',case when rp.place_id is null then extensions.st_y(rp.location::extensions.geometry) else extensions.st_y(p.location::extensions.geometry) end) order by rp.position) from public.route_points rp left join public.places p on p.id=rp.place_id where rp.route_id=v_route.id and (rp.place_id is null or private.stage11_visible_place(rp.place_id))),'[]'::jsonb));
end;
$$;
revoke all on function public.route_read(uuid,text) from public; grant execute on function public.route_read(uuid,text) to anon,authenticated,service_role;

-- Event records are sourced calendar instances. They are not a recurrence engine.
alter table public.events add column slug text;
alter table public.events add column organizer_name text;
alter table public.events add column venue_name text;
alter table public.events add column venue_address text;
alter table public.events add column source_kind text check (source_kind in ('editorial','external'));
alter table public.events add column source_observed_at timestamptz;
alter table public.events add column source_published_at timestamptz;
alter table public.events add column published_at timestamptz;
alter table public.events add column event_state text not null default 'scheduled' check (event_state in ('scheduled','postponed','cancelled'));
update public.events set slug=lower(replace(id::text,'-','')),source_kind=coalesce(source_kind,'editorial'),source_observed_at=coalesce(source_observed_at,created_at),published_at=case when publication_state='published' then coalesce(published_at,created_at) else published_at end where slug is null;
alter table public.events alter column slug set not null;
alter table public.events add constraint events_slug_key unique(slug);
alter table public.events add constraint events_duration_check check (ends_at <= starts_at + interval '31 days');
alter table public.events add constraint events_source_provenance_check check (source_kind is not null and private.community_https_url_valid(source_url) and source_observed_at is not null and (source_kind = 'editorial' or (char_length(btrim(coalesce(source_provider,''))) between 2 and 120 and char_length(btrim(coalesce(source_event_id,''))) between 2 and 180)));
alter table public.events add constraint events_published_at_check check (publication_state <> 'published' or published_at is not null);
alter table public.events drop constraint if exists events_booking_url_check;
alter table public.events add constraint events_booking_url_check check (booking_url is null or private.community_https_url_valid(booking_url));
alter table public.events add constraint events_organizer_name_check check (organizer_name is null or char_length(btrim(organizer_name)) between 2 and 180);
alter table public.events add constraint events_venue_name_check check (venue_name is null or char_length(btrim(venue_name)) between 2 and 180);
alter table public.events add constraint events_venue_address_check check (venue_address is null or char_length(btrim(venue_address)) between 2 and 300);
create or replace function private.stage11_event_guard() returns trigger language plpgsql set search_path='' as $$
begin
  if position('/' in new.time_zone) = 0 or not exists(select 1 from pg_timezone_names where name=new.time_zone) then raise exception 'Event timezone must be an IANA timezone' using errcode='22023'; end if;
  if new.place_id is not null and not private.stage11_visible_place(new.place_id) then raise exception 'Event place unavailable' using errcode='P0002'; end if;
  if new.venue_location is not null and not private.stage11_vilnius_point(new.venue_location) then raise exception 'Event venue must be in Vilnius' using errcode='22023'; end if;
  return new;
end; $$;
drop trigger if exists stage11_event_guard on public.events; create trigger stage11_event_guard before insert or update on public.events for each row execute function private.stage11_event_guard();
create or replace function private.stage11_event_slug_immutable() returns trigger language plpgsql set search_path='' as $$ begin if new.slug<>old.slug then raise exception 'Event slug is immutable' using errcode='42501'; end if; return new; end; $$;
drop trigger if exists events_stage11_immutable on public.events; create trigger events_stage11_immutable before update on public.events for each row execute function private.stage11_event_slug_immutable();
revoke insert,update,delete on public.events from authenticated;

-- Stable reviewed editorial content.  A route with no LineString is intentionally a
-- story connector; its stop coordinates are canonical places, not turn-by-turn travel.
insert into public.collections(id,owner_id,provenance_kind,title,slug,description,cover_treatment,visibility,status,curator_label,revision)
values('91000000-0000-4000-8000-000000000001',null,'editorial','Four versions of Vilnius','four-versions-of-vilnius-collection','Four distinct ways to encounter Vilnius through a deliberately small editorial sequence.','atlas','public','active','Vilnius Discovery editorial',1)
on conflict(id) do update set title=excluded.title,description=excluded.description,visibility=excluded.visibility,status=excluded.status,curator_label=excluded.curator_label,updated_at=clock_timestamp();
delete from public.collection_places where collection_id='91000000-0000-4000-8000-000000000001';
insert into public.collection_places(collection_id,place_id,position,contributor_id) select '91000000-0000-4000-8000-000000000001',id,row_number() over(order by array_position(array['vno-004','vno-002','vno-010','vno-011'],stable_key))-1,null from public.places where stable_key=any(array['vno-004','vno-002','vno-010','vno-011']);
insert into public.routes(id,owner_id,provenance_kind,title,slug,summary,mode,expected_duration_minutes,estimate_note,visibility,status,moderation_state,curator_label,revision)
values('92000000-0000-4000-8000-000000000001',null,'editorial','Four versions of Vilnius','four-versions-of-vilnius','An authored four-stop story connecting prison history, river-edge art, and a quiet garden.','walk',210,'Editorial estimate: allow roughly 210 minutes for the four stops and unhurried transitions.','public','published','approved','Vilnius Discovery editorial',1)
on conflict(id) do update set title=excluded.title,summary=excluded.summary,expected_duration_minutes=excluded.expected_duration_minutes,estimate_note=excluded.estimate_note,visibility=excluded.visibility,status=excluded.status,moderation_state=excluded.moderation_state,updated_at=clock_timestamp();
delete from public.route_points where route_id='92000000-0000-4000-8000-000000000001';
insert into public.route_points(route_id,position,place_id,location,label) select '92000000-0000-4000-8000-000000000001',row_number() over(order by array_position(array['vno-004','vno-002','vno-010','vno-011'],stable_key))-1,id,null,null from public.places where stable_key=any(array['vno-004','vno-002','vno-010','vno-011']);
insert into public.events(id,slug,title,summary,starts_at,ends_at,venue_location,time_zone,price_context,booking_url,source_provider,source_event_id,source_url,source_kind,source_observed_at,published_at,publication_state,moderation_state,event_state,organizer_name,venue_name,venue_address)
values('93000000-0000-4000-8000-000000000001','swedbank-vilnius-marathon-2026','Swedbank Vilnius Marathon 2026','Official 2026 programme instance for the Vilnius marathon, with practical attendance details retained from the organizer.','2026-09-13T03:30:00Z','2026-09-13T15:00:00Z',extensions.st_setsrid(extensions.st_makepoint(25.2877,54.6859),4326)::extensions.geography,'Europe/Vilnius','varies','https://www.vilniausmaratonas.lt/en/programa/','Vilnius Marathon','swedbank-vilnius-marathon-2026','https://www.vilniausmaratonas.lt/en/programa/','external','2026-09-06T00:00:00Z','2026-09-06T00:00:00Z','published','approved','scheduled','VšĮ Tarptautinis maratonas and Vilnius City Municipality','Katedros aikštė','Katedros aikštė, Vilnius')
on conflict(id) do update set title=excluded.title,summary=excluded.summary,starts_at=excluded.starts_at,ends_at=excluded.ends_at,venue_location=excluded.venue_location,time_zone=excluded.time_zone,price_context=excluded.price_context,booking_url=excluded.booking_url,source_provider=excluded.source_provider,source_event_id=excluded.source_event_id,source_url=excluded.source_url,source_kind=excluded.source_kind,source_observed_at=excluded.source_observed_at,published_at=excluded.published_at,publication_state=excluded.publication_state,moderation_state=excluded.moderation_state,event_state=excluded.event_state,organizer_name=excluded.organizer_name,venue_name=excluded.venue_name,venue_address=excluded.venue_address,updated_at=clock_timestamp();
