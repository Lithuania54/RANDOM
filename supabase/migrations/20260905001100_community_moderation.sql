-- Stage 10: community evidence is private/moderated input, never canonical truth.
-- All client reads and writes go through the constrained RPCs below.

create table private.moderator_accounts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  active boolean not null default true,
  granted_at timestamptz not null default clock_timestamp(),
  granted_by uuid references auth.users (id)
);

create table private.community_audit (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('submission', 'review', 'report')),
  item_id uuid not null,
  -- No foreign key: history must survive administrative cleanup of test users.
  actor_id uuid not null,
  action text not null,
  previous_state text,
  next_state text,
  revision integer not null,
  note text,
  changed_content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(changed_content) = 'object'),
  created_at timestamptz not null default clock_timestamp()
);

create table private.community_operations (
  user_id uuid not null references public.profiles (id) on delete cascade,
  operation_id uuid not null,
  command text not null,
  payload jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, operation_id),
  check (jsonb_typeof(payload) = 'object'),
  check (jsonb_typeof(result) = 'object')
);

create index community_operations_owner_time_idx
  on private.community_operations (user_id, created_at desc);
create index community_audit_item_time_idx
  on private.community_audit (kind, item_id, created_at desc);

create or replace function private.community_audit_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'Community audit history is append-only' using errcode = '42501';
end;
$$;
revoke all on function private.community_audit_immutable() from public, anon,
  authenticated, service_role;
create trigger community_audit_immutable
  before update or delete or truncate on private.community_audit
  for each statement execute function private.community_audit_immutable();

alter table private.moderator_accounts enable row level security;
alter table private.community_audit enable row level security;
alter table private.community_operations enable row level security;

revoke all on table private.moderator_accounts, private.community_audit,
  private.community_operations from public, anon, authenticated, service_role;
-- Role assignment is an operational action performed with a database-owner/admin path,
-- not an application credential. Audit and operation tables have no ordinary DML grants.
grant select, insert, update, delete on private.moderator_accounts to service_role;

alter table public.submissions
  add column if not exists revision integer not null default 0,
  add column if not exists reason text,
  add column if not exists base_updated_at timestamptz,
  add column if not exists base_snapshot jsonb,
  add column if not exists author_message text;
alter table public.reviews
  add column if not exists revision integer not null default 0,
  add column if not exists author_message text;
alter table public.reports
  add column if not exists revision integer not null default 0;
alter table public.submission_votes
  add column if not exists revision integer not null default 0,
  add column if not exists updated_at timestamptz not null default clock_timestamp();

alter table public.reviews alter column body drop not null;
alter table public.reviews drop constraint if exists reviews_body_check;
alter table public.reviews add constraint reviews_body_check
  check (body is null or char_length(btrim(body)) between 1 and 2000);
alter table public.reviews drop constraint if exists reviews_overall_value_check;
alter table public.reviews add constraint reviews_overall_value_check
  check (overall_value in (0, 0.5, 1));
alter table public.reviews drop constraint if exists reviews_moderation_state_check;
alter table public.reviews add constraint reviews_moderation_state_check
  check (moderation_state in ('pending', 'published', 'rejected', 'withdrawn', 'hidden'));

alter table public.submissions drop constraint if exists submissions_workflow_state_check;
alter table public.submissions drop constraint if exists submissions_check1;
update public.submissions set workflow_state = 'submitted' where workflow_state = 'pending';
update public.submissions set workflow_state = 'accepted_for_curation' where workflow_state = 'approved';
alter table public.submissions alter column workflow_state set default 'draft';
alter table public.submissions add constraint submissions_workflow_state_check
  check (workflow_state in ('draft', 'submitted', 'under_review', 'needs_changes',
    'accepted_for_curation', 'rejected', 'withdrawn'));
alter table public.submissions add constraint submissions_resolution_check
  check ((workflow_state in ('accepted_for_curation', 'rejected')) = (resolved_at is not null));
alter table public.submissions add constraint submissions_reason_check
  check (reason is null or char_length(btrim(reason)) between 10 and 1000);
alter table public.submissions add constraint submissions_base_snapshot_check
  check (base_snapshot is null or jsonb_typeof(base_snapshot) = 'object');

alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('place', 'review', 'submission'));

revoke all on table public.reviews, public.review_traits, public.submissions,
  public.submission_votes, public.reports from anon, authenticated;
-- Stage 5 granted selected columns directly.  Table-level REVOKE does not remove
-- those grants, so remove them explicitly before exposing RPC-only writes.
revoke all (overall_value, body, visit_context, visited_on, updated_at) on public.reviews from authenticated;
revoke all (value, applicability_context) on public.review_traits from authenticated;
revoke all (proposed_fields, proposed_location, evidence, updated_at) on public.submissions from authenticated;
grant all on table public.reviews, public.review_traits, public.submissions,
  public.submission_votes, public.reports to service_role;

-- Completed-review events are emitted atomically by the trusted command, not forged
-- independently by the browser (the save events already follow the same boundary).
drop policy if exists interactions_owner_insert on public.user_place_interactions;
create policy interactions_owner_insert on public.user_place_interactions
  for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and user_id = (select auth.uid())
    and event_name <> all (array[
      'discovery_saved'::text,
      'discovery_unsaved'::text,
      'review_submitted'::text
    ])
  );

create or replace function private.community_is_moderator(p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.moderator_accounts
    where user_id = p_user_id and active
  );
$$;
revoke all on function private.community_is_moderator(uuid) from public, anon, authenticated;

create or replace function public.is_current_moderator()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and private.community_is_moderator(auth.uid());
$$;
revoke all on function public.is_current_moderator() from public, anon;
grant execute on function public.is_current_moderator() to authenticated;

create or replace function private.community_json_has_only(p_value jsonb, p_keys text[])
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_value) = 'object'
    and not exists (select 1 from jsonb_object_keys(p_value) as key where key <> all(p_keys));
$$;

create or replace function private.community_json_integer(p_value jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_value) = 'number' and p_value #>> '{}' ~ '^(0|[1-9][0-9]*)$';
$$;

create or replace function private.community_json_uuid(p_value jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_value) = 'string'
    and lower(p_value #>> '{}') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
$$;

create or replace function private.community_json_text_between(
  p_value jsonb, p_min integer, p_max integer
) returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_value) = 'string'
    and char_length(btrim(p_value #>> '{}')) >= p_min
    and char_length(p_value #>> '{}') <= p_max;
$$;

create or replace function private.community_json_timestamp(p_value jsonb)
returns boolean language plpgsql stable set search_path = '' as $$
begin
  if jsonb_typeof(p_value) is distinct from 'string' then return false; end if;
  perform (p_value #>> '{}')::timestamptz;
  return true;
exception when others then return false;
end;
$$;

create or replace function private.community_https_url_valid(p_url text)
returns boolean language sql immutable set search_path = '' as $$
  select p_url is not null
    and char_length(p_url) between 1 and 500
    and p_url = btrim(p_url)
    and p_url !~ '[[:space:]]'
    and strpos(p_url, chr(92)) = 0
    -- The host expression excludes credentials, ports, IP literals, and undotted
    -- host names; use lower() because URL protocol/host matching is case-insensitive.
    and lower(p_url) ~ '^https://[a-z0-9]([a-z0-9.-]*[a-z0-9])?[.][a-z]{2,}(/|[?#]|$)'
    and lower(p_url) !~ '^https://[^/?#]*[.][.]'
    and lower(p_url) !~ '^https://([a-z0-9-]+[.])*(localhost|local|internal|invalid|test)(/|[?#]|$)';
$$;

create or replace function private.community_https_urls_valid(p_urls jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_urls) = 'array'
    and jsonb_array_length(p_urls) between 1 and 3
    and not exists (
      select 1 from jsonb_array_elements(p_urls) as item
      where jsonb_typeof(item) is distinct from 'string'
        or private.community_https_url_valid(item #>> '{}') is not true
    );
$$;

revoke all on function private.community_json_has_only(jsonb, text[]),
  private.community_json_integer(jsonb), private.community_json_uuid(jsonb),
  private.community_json_text_between(jsonb, integer, integer),
  private.community_json_timestamp(jsonb), private.community_https_url_valid(text),
  private.community_https_urls_valid(jsonb) from public, anon, authenticated;

create or replace function private.community_actor(p_user_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_status text;
begin
  select contributor_status into v_status from public.profiles where id = p_user_id for update;
  if not found or v_status = 'suspended' then
    raise exception 'Community participation is unavailable' using errcode = '42501';
  end if;
  return v_status;
end;
$$;
revoke all on function private.community_actor(uuid) from public, anon, authenticated;

-- A correction is tied to the meaningful canonical fields, rather than to the
-- incidental updated_at value (which is not maintained by every admin path).
create or replace function private.community_place_snapshot(p_place_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', canonical_name,
    'category', category,
    'editorial_summary', editorial_summary,
    'official_address', official_address,
    'operating_status', operating_status,
    'longitude', extensions.st_x(location::extensions.geometry),
    'latitude', extensions.st_y(location::extensions.geometry)
  )
  from public.places where id = p_place_id;
$$;
revoke all on function private.community_place_snapshot(uuid) from public, anon, authenticated;

create or replace function private.community_moderation_history(p_kind text, p_item_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id::text,
    'action', a.action,
    'previous_state', a.previous_state,
    'next_state', a.next_state,
    'revision', a.revision,
    'actor_name', (select p.display_name from public.profiles p where p.id = a.actor_id),
    'note', a.note,
    'changed_content', a.changed_content,
    'created_at', a.created_at
  ) order by a.created_at), '[]'::jsonb)
  from private.community_audit a where a.kind = p_kind and a.item_id = p_item_id;
$$;
revoke all on function private.community_moderation_history(text, uuid)
  from public, anon, authenticated;

create or replace function private.community_report_target_context(
  p_target_type text, p_target_id uuid
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_target_type = 'place' then
    return (select private.community_place_snapshot(p_target_id));
  elsif p_target_type = 'review' then
    return (select jsonb_build_object(
      'kind','review','id',r.id,'place_name',p.canonical_name,
      'author_name',profile.display_name,
      'assessment',case r.overall_value when 1 then 'Worth the visit' when 0.5 then 'Mixed' else 'Not for me' end,
      'body',coalesce(r.body,''),'visit_context',r.visit_context,'visited_on',r.visited_on,
      'traits',coalesce((select jsonb_object_agg(t.dimension_key,t.value)
        from public.review_traits t where t.review_id=r.id),'{}'::jsonb),
      'state',r.moderation_state,'revision',r.revision)
      from public.reviews r join public.places p on p.id=r.place_id
      join public.profiles profile on profile.id=r.author_id where r.id=p_target_id);
  elsif p_target_type = 'submission' then
    return (select jsonb_build_object(
      'kind','submission','id',s.id,'submission_type',s.submission_type,
      'proposed_fields',s.proposed_fields,'evidence',s.evidence,'reason',s.reason,
      'state',s.workflow_state,'revision',s.revision,
      'author_name',profile.display_name)
      from public.submissions s join public.profiles profile on profile.id=s.author_id
      where s.id=p_target_id);
  end if;
  return null;
end;
$$;
revoke all on function private.community_report_target_context(text, uuid)
  from public, anon, authenticated;

create or replace function private.community_assert_rate(
  p_user_id uuid, p_command text
) returns void language plpgsql security definer set search_path = '' as $$
declare v_hour_count integer; v_day_count integer;
begin
  select count(*) into v_hour_count from private.community_operations
    where user_id = p_user_id and created_at >= clock_timestamp() - interval '1 hour';
  if v_hour_count >= 60 then
    raise exception 'Community request limit reached' using errcode = 'P0001';
  end if;
  if p_command in ('submission_save', 'review_save', 'report_create') then
    select count(*) into v_day_count from private.community_operations
      where user_id = p_user_id and command = p_command
        and created_at >= date_trunc('day', clock_timestamp());
    if v_day_count >= 10 then
      raise exception 'Daily community request limit reached' using errcode = 'P0001';
    end if;
  end if;
end;
$$;
revoke all on function private.community_assert_rate(uuid, text) from public, anon, authenticated;

create or replace function public.community_command(
  p_operation_id uuid, p_command text, p_payload jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_prior private.community_operations%rowtype;
  v_submission public.submissions%rowtype;
  v_review public.reviews%rowtype;
  v_report public.reports%rowtype;
  v_place public.places%rowtype;
  v_id uuid;
  v_expected integer;
  v_state text;
  v_result jsonb;
  v_type text;
  v_target uuid;
  v_longitude double precision;
  v_latitude double precision;
  v_fields jsonb;
  v_evidence jsonb;
  v_traits jsonb;
  v_note text;
  v_action text;
  v_previous text;
begin
  if v_actor is null or p_operation_id is null or p_command is null or (p_command = any (array[
    'submission_save', 'submission_withdraw', 'vote', 'review_save', 'review_withdraw',
    'report_create', 'moderate'
  ])) is not true or jsonb_typeof(p_payload) is distinct from 'object'
    or coalesce(octet_length(p_payload::text), 32769) > 32768 then
    raise exception 'Invalid community command' using errcode = '22023';
  end if;
  perform private.community_actor(v_actor);
  select * into v_prior from private.community_operations
    where user_id = v_actor and operation_id = p_operation_id;
  if found then
    if v_prior.command <> p_command or v_prior.payload <> p_payload then
      raise exception 'Operation ID already used for a different command' using errcode = '22023';
    end if;
    return v_prior.result || jsonb_build_object('duplicate', true);
  end if;
  perform private.community_assert_rate(v_actor, p_command);

  if p_command = 'submission_save' then
    if not private.community_json_has_only(p_payload, array['id','expected_revision','submission_type',
      'target_place_id','proposed_fields','longitude','latitude','evidence','reason','base_updated_at','submit']) then
      raise exception 'Unsupported submission payload' using errcode = '22023';
    end if;
    if not (p_payload ?& array['expected_revision','submission_type','target_place_id','proposed_fields','longitude','latitude','evidence','reason','base_updated_at','submit'])
      or private.community_json_integer(p_payload->'expected_revision') is not true
      or jsonb_typeof(p_payload->'submission_type') is distinct from 'string'
      or jsonb_typeof(p_payload->'target_place_id') not in ('null','string')
      or (jsonb_typeof(p_payload->'target_place_id') = 'string' and private.community_json_uuid(p_payload->'target_place_id') is not true)
      or jsonb_typeof(p_payload->'proposed_fields') is distinct from 'object'
      or jsonb_typeof(p_payload->'longitude') not in ('null','number')
      or jsonb_typeof(p_payload->'latitude') not in ('null','number')
      or jsonb_typeof(p_payload->'evidence') is distinct from 'array'
      or jsonb_typeof(p_payload->'reason') is distinct from 'string'
      or jsonb_typeof(p_payload->'base_updated_at') not in ('null','string')
      or jsonb_typeof(p_payload->'submit') is distinct from 'boolean'
      or (p_payload ? 'id' and jsonb_typeof(p_payload->'id') not in ('null','string'))
      or (jsonb_typeof(p_payload->'id') = 'string' and private.community_json_uuid(p_payload->'id') is not true) then
      raise exception 'Invalid submission payload' using errcode = '22023';
    end if;
    v_id := nullif(p_payload->>'id','')::uuid;
    v_expected := coalesce((p_payload->>'expected_revision')::integer, -1);
    v_type := p_payload->>'submission_type';
    v_target := nullif(p_payload->>'target_place_id','')::uuid;
    v_fields := coalesce(p_payload->'proposed_fields', '{}'::jsonb);
    v_evidence := coalesce(p_payload->'evidence', '[]'::jsonb);
    v_longitude := nullif(p_payload->>'longitude','')::double precision;
    v_latitude := nullif(p_payload->>'latitude','')::double precision;
    if v_type not in ('new_place','place_correction') or v_expected < 0
      or jsonb_typeof(v_fields) is distinct from 'object' or private.community_https_urls_valid(v_evidence) is not true
      or coalesce(char_length(btrim(p_payload->>'reason')), 0) < 10
      or coalesce(char_length(p_payload->>'reason'), 1001) > 1000 then
      raise exception 'Invalid submission' using errcode = '22023';
    end if;
    if not private.community_json_has_only(v_fields, array['name','category','editorial_summary','official_address','operating_status']) then
      raise exception 'Unsupported proposed field' using errcode = '22023';
    end if;
    if (v_fields ? 'name' and private.community_json_text_between(v_fields->'name',2,120) is not true)
      or (v_fields ? 'category' and (jsonb_typeof(v_fields->'category') is distinct from 'string'
        or v_fields->>'category' not in ('art','culture','food','history','nature','viewpoint','walk','architecture')))
      or (v_fields ? 'editorial_summary' and private.community_json_text_between(v_fields->'editorial_summary',20,600) is not true)
      or (v_fields ? 'official_address' and private.community_json_text_between(v_fields->'official_address',3,200) is not true)
      or (v_fields ? 'operating_status' and (jsonb_typeof(v_fields->'operating_status') is distinct from 'string'
        or v_fields->>'operating_status' not in ('active','temporarily_closed','permanently_closed'))) then
      raise exception 'Invalid proposed field value' using errcode = '22023';
    end if;
    if (v_longitude is null) <> (v_latitude is null)
      or (v_longitude is not null and (v_longitude not between 25.0 and 25.5 or v_latitude not between 54.55 and 54.85)) then
      raise exception 'Location is outside the Vilnius contribution area' using errcode = '22023';
    end if;
    if v_type = 'new_place' then
      if v_target is not null or v_longitude is null
        or coalesce(char_length(btrim(v_fields->>'name')),0) not between 2 and 120
        or coalesce(char_length(btrim(v_fields->>'editorial_summary')),0) not between 20 and 600
        or coalesce(char_length(btrim(v_fields->>'official_address')),0) not between 3 and 200
        or v_fields->>'category' not in ('art','culture','food','history','nature','viewpoint','walk','architecture') then
        raise exception 'New-place proposal is incomplete' using errcode = '22023';
      end if;
      if v_id is null then
        if v_expected <> 0 then raise exception 'New submission revision must be zero' using errcode = '40001'; end if;
        insert into public.submissions(author_id, submission_type, proposed_fields, proposed_location,
          evidence, reason, workflow_state, revision)
        values (v_actor, v_type, v_fields, extensions.st_setsrid(extensions.st_makepoint(v_longitude,v_latitude),4326)::extensions.geography,
          v_evidence, p_payload->>'reason', case when (p_payload->>'submit')::boolean then 'submitted' else 'draft' end, 1)
        returning * into v_submission;
      else
        select * into v_submission from public.submissions where id=v_id and author_id=v_actor for update;
        if not found or v_submission.workflow_state not in ('draft','needs_changes')
          or v_submission.submission_type is distinct from 'new_place' or v_submission.target_place_id is not null then
          raise exception 'Submission cannot be edited' using errcode = '42501';
        end if;
        if v_submission.revision <> v_expected then raise exception 'Submission has changed' using errcode = '40001'; end if;
        v_previous := v_submission.workflow_state;
        update public.submissions set proposed_fields=v_fields,
          proposed_location=extensions.st_setsrid(extensions.st_makepoint(v_longitude,v_latitude),4326)::extensions.geography,
          evidence=v_evidence, reason=p_payload->>'reason', workflow_state=case when (p_payload->>'submit')::boolean then 'submitted' else workflow_state end,
          revision=revision+1, updated_at=clock_timestamp() where id=v_id returning * into v_submission;
      end if;
      insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,note,changed_content)
      values ('submission',v_submission.id,v_actor,case when v_id is null then 'create' else 'edit' end,
        v_previous,v_submission.workflow_state,v_submission.revision,null,p_payload);
    else
      if v_target is null then raise exception 'Correction target is required' using errcode = '22023'; end if;
      select * into v_place from public.places where id = v_target and publication_state='published'
        and moderation_state='approved' and verification_status='verified' and operating_status <> 'permanently_closed' for share;
      if not found or (v_fields = '{}'::jsonb and v_longitude is null) then raise exception 'Correction target or changes are unavailable' using errcode = 'P0002'; end if;
      if private.community_json_timestamp(p_payload->'base_updated_at') is not true
        or (p_payload->>'base_updated_at')::timestamptz is distinct from v_place.updated_at then
        raise exception 'Correction base is stale; resubmit against the current place' using errcode = '40001';
      end if;
      if v_id is null then
        if v_expected <> 0 then raise exception 'New submission revision must be zero' using errcode = '40001'; end if;
        insert into public.submissions(author_id,submission_type,target_place_id,proposed_fields,proposed_location,evidence,reason,
          base_updated_at,base_snapshot,workflow_state,revision)
        values (v_actor,v_type,v_target,v_fields,case when v_longitude is null then null else extensions.st_setsrid(extensions.st_makepoint(v_longitude,v_latitude),4326)::extensions.geography end,
          v_evidence,p_payload->>'reason',v_place.updated_at,private.community_place_snapshot(v_target),
          case when (p_payload->>'submit')::boolean then 'submitted' else 'draft' end,1) returning * into v_submission;
      else
        select * into v_submission from public.submissions where id=v_id and author_id=v_actor for update;
        if not found or v_submission.workflow_state not in ('draft','needs_changes')
          or v_submission.submission_type is distinct from 'place_correction' or v_submission.target_place_id is distinct from v_target then raise exception 'Submission cannot be edited' using errcode = '42501'; end if;
        if v_submission.revision <> v_expected then raise exception 'Submission has changed' using errcode = '40001'; end if;
        if v_submission.base_snapshot is distinct from private.community_place_snapshot(v_target) then raise exception 'Correction base is stale; resubmit against the current place' using errcode = '40001'; end if;
        v_previous := v_submission.workflow_state;
        update public.submissions set proposed_fields=v_fields, proposed_location=case when v_longitude is null then null else extensions.st_setsrid(extensions.st_makepoint(v_longitude,v_latitude),4326)::extensions.geography end,
          evidence=v_evidence, reason=p_payload->>'reason', workflow_state=case when (p_payload->>'submit')::boolean then 'submitted' else workflow_state end,
          revision=revision+1, updated_at=clock_timestamp() where id=v_id returning * into v_submission;
      end if;
      insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,note,changed_content)
      values ('submission',v_submission.id,v_actor,case when v_id is null then 'create' else 'edit' end,v_previous,v_submission.workflow_state,v_submission.revision,null,p_payload);
    end if;
    v_result := jsonb_build_object('id',v_submission.id,'state',v_submission.workflow_state,'revision',v_submission.revision,'duplicate',false);

  elsif p_command = 'submission_withdraw' then
    if not private.community_json_has_only(p_payload, array['id','expected_revision']) then raise exception 'Unsupported submission payload' using errcode='22023'; end if;
    if not (p_payload ?& array['id','expected_revision']) or private.community_json_uuid(p_payload->'id') is not true
      or private.community_json_integer(p_payload->'expected_revision') is not true then raise exception 'Invalid submission payload' using errcode='22023'; end if;
    v_id := (p_payload->>'id')::uuid; v_expected := (p_payload->>'expected_revision')::integer;
    select * into v_submission from public.submissions where id=v_id and author_id=v_actor for update;
    if not found or v_submission.workflow_state not in ('draft','submitted','needs_changes') then raise exception 'Submission cannot be withdrawn' using errcode='42501'; end if;
    if v_submission.revision <> v_expected then raise exception 'Submission has changed' using errcode='40001'; end if;
    v_previous:=v_submission.workflow_state;
    update public.submissions set workflow_state='withdrawn',revision=revision+1,updated_at=clock_timestamp() where id=v_id returning * into v_submission;
    insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,changed_content) values ('submission',v_id,v_actor,'withdraw',v_previous,'withdrawn',v_submission.revision,p_payload);
    v_result := jsonb_build_object('id',v_id,'state','withdrawn','revision',v_submission.revision,'duplicate',false);

  elsif p_command = 'vote' then
    if not private.community_json_has_only(p_payload, array['submission_id','vote_type','expected_revision']) then raise exception 'Unsupported vote payload' using errcode='22023'; end if;
    if not (p_payload ?& array['submission_id','vote_type','expected_revision']) or private.community_json_uuid(p_payload->'submission_id') is not true
      or private.community_json_integer(p_payload->'expected_revision') is not true
      or jsonb_typeof(p_payload->'vote_type') not in ('null','string') then raise exception 'Invalid vote payload' using errcode='22023'; end if;
    v_id := (p_payload->>'submission_id')::uuid; v_expected := coalesce((p_payload->>'expected_revision')::integer, -1);
    select * into v_submission from public.submissions where id=v_id for update;
    if not found or v_submission.submission_type <> 'new_place' or v_submission.workflow_state <> 'under_review' or v_submission.author_id=v_actor then raise exception 'Submission is not eligible for a vote' using errcode='42501'; end if;
    if v_submission.revision <> v_expected then raise exception 'Submission has changed' using errcode='40001'; end if;
    if p_payload->>'vote_type' is null then delete from public.submission_votes where submission_id=v_id and user_id=v_actor;
    elsif p_payload->>'vote_type' in ('support','challenge') then
      insert into public.submission_votes(submission_id,user_id,vote_type,revision,updated_at) values(v_id,v_actor,p_payload->>'vote_type',1,clock_timestamp())
      on conflict(submission_id,user_id) do update set vote_type=excluded.vote_type,revision=public.submission_votes.revision+1,updated_at=clock_timestamp();
    else raise exception 'Invalid vote' using errcode='22023'; end if;
    v_result := jsonb_build_object('id',v_id,'state',v_submission.workflow_state,'revision',v_submission.revision,'duplicate',false);

  elsif p_command = 'review_save' then
    if not private.community_json_has_only(p_payload, array['place_id','expected_revision','overall_value','body','visit_context','visited_on','traits']) then raise exception 'Unsupported review payload' using errcode='22023'; end if;
    if not (p_payload ?& array['place_id','expected_revision','overall_value','body','visit_context','visited_on','traits'])
      or private.community_json_uuid(p_payload->'place_id') is not true
      or private.community_json_integer(p_payload->'expected_revision') is not true
      or jsonb_typeof(p_payload->'overall_value') is distinct from 'number'
      or jsonb_typeof(p_payload->'body') is distinct from 'string'
      or jsonb_typeof(p_payload->'visit_context') is distinct from 'string'
      or jsonb_typeof(p_payload->'visited_on') not in ('null','string')
      or jsonb_typeof(p_payload->'traits') is distinct from 'object' then raise exception 'Invalid review payload' using errcode='22023'; end if;
    v_target := (p_payload->>'place_id')::uuid; v_expected := coalesce((p_payload->>'expected_revision')::integer, 0); v_traits:=coalesce(p_payload->'traits','{}'::jsonb);
    select * into v_place from public.places where id=v_target and publication_state='published' and moderation_state='approved' and verification_status='verified' and operating_status <> 'permanently_closed' for share;
    if not found or p_payload->>'overall_value' not in ('0','0.5','1') or not private.community_json_has_only(v_traits,array['quiet','atmospheric','unexpected']) then raise exception 'Invalid review' using errcode='22023'; end if;
    if exists (select 1 from jsonb_each(v_traits) where jsonb_typeof(value) is distinct from 'number' or value #>> '{}' not in ('-1','0','1')) then raise exception 'Invalid review trait' using errcode='22023'; end if;
    if char_length(p_payload->>'body')>2000 or char_length(p_payload->>'visit_context')>200
      or (p_payload->>'visited_on' is not null and ((p_payload->>'visited_on') !~ '^[1-9][0-9]{3}-(0[1-9]|1[0-2])-01$' or (p_payload->>'visited_on')::date < date '1900-01-01' or (p_payload->>'visited_on')::date > current_date)) then raise exception 'Invalid review context' using errcode='22023'; end if;
    select * into v_review from public.reviews where author_id=v_actor and place_id=v_target for update;
    if not found and v_expected <> 0 then raise exception 'New review revision must be zero' using errcode='40001'; end if;
    if found and v_review.revision <> v_expected then raise exception 'Review has changed' using errcode='40001'; end if;
    if found and v_review.moderation_state not in ('pending','published','rejected') then raise exception 'Review cannot be edited' using errcode='42501'; end if;
    v_previous:=case when found then v_review.moderation_state else null end;
    if found then update public.reviews set overall_value=(p_payload->>'overall_value')::numeric,body=nullif(btrim(p_payload->>'body'),''),visit_context=nullif(btrim(p_payload->>'visit_context'),''),visited_on=nullif(p_payload->>'visited_on','')::date,moderation_state='pending',revision=revision+1,updated_at=clock_timestamp() where id=v_review.id returning * into v_review;
    else insert into public.reviews(author_id,place_id,overall_value,body,visit_context,visited_on,moderation_state,revision) values(v_actor,v_target,(p_payload->>'overall_value')::numeric,nullif(btrim(p_payload->>'body'),''),nullif(btrim(p_payload->>'visit_context'),''),nullif(p_payload->>'visited_on','')::date,'pending',1) returning * into v_review; end if;
    delete from public.review_traits where review_id=v_review.id;
    insert into public.review_traits(review_id,dimension_key,value) select v_review.id,key,(value #>> '{}')::numeric from jsonb_each(v_traits) where value #>> '{}' in ('-1','0','1');
    insert into public.user_place_interactions(user_id,place_id,event_name,idempotency_key) values(v_actor,v_target,'review_submitted','community-review:'||p_operation_id::text);
    insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,changed_content) values('review',v_review.id,v_actor,case when v_previous is null then 'create' else 'edit' end,v_previous,'pending',v_review.revision,p_payload);
    v_result:=jsonb_build_object('id',v_review.id,'state','pending','revision',v_review.revision,'duplicate',false);

  elsif p_command = 'review_withdraw' then
    if not private.community_json_has_only(p_payload, array['id','expected_revision']) then raise exception 'Unsupported review payload' using errcode='22023'; end if;
    if not (p_payload ?& array['id','expected_revision']) or private.community_json_uuid(p_payload->'id') is not true or private.community_json_integer(p_payload->'expected_revision') is not true then raise exception 'Invalid review payload' using errcode='22023'; end if;
    v_id:=(p_payload->>'id')::uuid; v_expected:=(p_payload->>'expected_revision')::integer;
    select * into v_review from public.reviews where id=v_id and author_id=v_actor for update;
    if not found or v_review.revision<>v_expected or v_review.moderation_state not in ('pending','rejected') then raise exception 'Review cannot be withdrawn' using errcode='42501'; end if;
    v_previous:=v_review.moderation_state;
    update public.reviews set moderation_state='withdrawn',revision=revision+1,updated_at=clock_timestamp() where id=v_id returning * into v_review;
    insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,changed_content) values('review',v_id,v_actor,'withdraw',v_previous,'withdrawn',v_review.revision,p_payload);
    v_result:=jsonb_build_object('id',v_id,'state','withdrawn','revision',v_review.revision,'duplicate',false);

  elsif p_command = 'report_create' then
    if not private.community_json_has_only(p_payload, array['target_type','target_id','reason','details']) then raise exception 'Unsupported report payload' using errcode='22023'; end if;
    if not (p_payload ?& array['target_type','target_id','reason','details']) or jsonb_typeof(p_payload->'target_type') is distinct from 'string' or private.community_json_uuid(p_payload->'target_id') is not true or jsonb_typeof(p_payload->'reason') is distinct from 'string' or jsonb_typeof(p_payload->'details') is distinct from 'string' then raise exception 'Invalid report payload' using errcode='22023'; end if;
    v_type:=p_payload->>'target_type'; v_target:=(p_payload->>'target_id')::uuid;
    if v_type not in ('place','review','submission') or coalesce(char_length(p_payload->>'details'),0)>2000 or p_payload->>'reason' not in ('incorrect','unsafe','rights','spam','harassment','other') then raise exception 'Invalid report' using errcode='22023'; end if;
    if v_type='place' then perform 1 from public.places where id=v_target and publication_state='published' and moderation_state='approved' and verification_status='verified' and operating_status <> 'permanently_closed';
    elsif v_type='review' then perform 1 from public.reviews r join public.places p on p.id=r.place_id where r.id=v_target and r.moderation_state='published' and r.author_id<>v_actor and p.publication_state='published' and p.moderation_state='approved' and p.verification_status='verified' and p.operating_status <> 'permanently_closed';
    else perform 1 from public.submissions where id=v_target and author_id<>v_actor and submission_type='new_place' and workflow_state='under_review'; end if;
    if not found then raise exception 'Report target is unavailable' using errcode='P0002'; end if;
    select * into v_report from public.reports where reporter_id=v_actor and target_type=v_type and target_id=v_target for update;
    if found then v_result:=jsonb_build_object('id',v_report.id,'state',v_report.state,'revision',v_report.revision,'duplicate',true);
    else insert into public.reports(reporter_id,target_type,target_id,reason,details,state,revision) values(v_actor,v_type,v_target,p_payload->>'reason',nullif(btrim(p_payload->>'details'),''),'open',1) returning * into v_report;
      insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,changed_content) values('report',v_report.id,v_actor,'create',null,'open',1,p_payload);
      v_result:=jsonb_build_object('id',v_report.id,'state','open','revision',1,'duplicate',false); end if;

  elsif p_command = 'moderate' then
    if not private.community_json_has_only(p_payload, array['kind','id','expected_revision','action','note','author_message']) then raise exception 'Unsupported moderation payload' using errcode='22023'; end if;
    if not (p_payload ?& array['kind','id','expected_revision','action','note'])
      or jsonb_typeof(p_payload->'kind') is distinct from 'string'
      or private.community_json_uuid(p_payload->'id') is not true
      or private.community_json_integer(p_payload->'expected_revision') is not true
      or jsonb_typeof(p_payload->'action') is distinct from 'string'
      or jsonb_typeof(p_payload->'note') is distinct from 'string'
      or (p_payload ? 'author_message' and jsonb_typeof(p_payload->'author_message') not in ('null','string')) then raise exception 'Invalid moderation payload' using errcode='22023'; end if;
    if not private.community_is_moderator(v_actor) then raise exception 'Moderator authority required' using errcode='42501'; end if;
    v_type:=p_payload->>'kind'; v_id:=(p_payload->>'id')::uuid; v_expected:=(p_payload->>'expected_revision')::integer; v_action:=p_payload->>'action'; v_note:=p_payload->>'note';
    if v_type not in ('submission','review','report')
      or coalesce(char_length(btrim(v_note)),0) < 10 or char_length(v_note) > 1000
      or (p_payload ? 'author_message' and coalesce(char_length(p_payload->>'author_message'), 0) > 1000) then raise exception 'Invalid moderation command' using errcode='22023'; end if;
    if v_type='submission' then
      select * into v_submission from public.submissions where id=v_id for update;
      if not found or v_submission.revision<>v_expected or v_submission.author_id=v_actor then raise exception 'Submission is unavailable for moderation' using errcode='42501'; end if;
      if v_action='begin_review' and v_submission.workflow_state='submitted' then v_state:='under_review';
      elsif v_action='needs_changes' and v_submission.workflow_state='under_review' and coalesce(char_length(btrim(p_payload->>'author_message')),0) between 10 and 1000 then v_state:='needs_changes';
      elsif v_action='reject' and v_submission.workflow_state='under_review' then v_state:='rejected';
      elsif v_action='accept_for_curation' and v_submission.workflow_state='under_review' and (v_submission.submission_type='new_place' or v_submission.base_snapshot is not distinct from private.community_place_snapshot(v_submission.target_place_id)) then v_state:='accepted_for_curation';
      else raise exception 'Invalid submission transition' using errcode='22023'; end if;
      v_previous:=v_submission.workflow_state;
      update public.submissions set workflow_state=v_state,assigned_moderator_id=v_actor,resolution_note=v_note,author_message=case when v_state='needs_changes' then p_payload->>'author_message' else author_message end,resolved_at=case when v_state in ('accepted_for_curation','rejected') then clock_timestamp() else null end,revision=revision+1,updated_at=clock_timestamp() where id=v_id returning * into v_submission;
      insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,note,changed_content) values('submission',v_id,v_actor,v_action,v_previous,v_state,v_submission.revision,v_note,p_payload);
      v_result:=jsonb_build_object('id',v_id,'state',v_state,'revision',v_submission.revision,'duplicate',false);
    elsif v_type='review' then
      select * into v_review from public.reviews where id=v_id for update;
      if not found or v_review.revision<>v_expected or v_review.author_id=v_actor then raise exception 'Review is unavailable for moderation' using errcode='42501'; end if;
      if v_action='publish' and v_review.moderation_state='pending' then v_state:='published'; elsif v_action='hide' and v_review.moderation_state='published' then v_state:='hidden'; elsif v_action='restore' and v_review.moderation_state='hidden' then v_state:='published'; elsif v_action='reject' and v_review.moderation_state='pending' then v_state:='rejected'; else raise exception 'Invalid review transition' using errcode='22023'; end if;
      v_previous:=v_review.moderation_state;
      update public.reviews set moderation_state=v_state,author_message=case when v_state='rejected' then p_payload->>'author_message' else author_message end,revision=revision+1,updated_at=clock_timestamp() where id=v_id returning * into v_review;
      insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,note,changed_content) values('review',v_id,v_actor,v_action,v_previous,v_state,v_review.revision,v_note,p_payload);
      v_result:=jsonb_build_object('id',v_id,'state',v_state,'revision',v_review.revision,'duplicate',false);
    else
      select * into v_report from public.reports where id=v_id for update;
      if not found or v_report.revision<>v_expected or v_report.reporter_id=v_actor then raise exception 'Report is unavailable for moderation' using errcode='42501'; end if;
      if v_action='begin_review' and v_report.state='open' then v_state:='under_review'; elsif v_action='resolve' and v_report.state='under_review' then v_state:='resolved'; elsif v_action='dismiss' and v_report.state='under_review' then v_state:='dismissed'; else raise exception 'Invalid report transition' using errcode='22023'; end if;
      v_previous:=v_report.state;
      update public.reports set state=v_state,assigned_moderator_id=v_actor,resolution_note=v_note,resolved_at=case when v_state in ('resolved','dismissed') then clock_timestamp() else null end,revision=revision+1,updated_at=clock_timestamp() where id=v_id returning * into v_report;
      insert into private.community_audit(kind,item_id,actor_id,action,previous_state,next_state,revision,note,changed_content) values('report',v_id,v_actor,v_action,v_previous,v_state,v_report.revision,v_note,p_payload);
      v_result:=jsonb_build_object('id',v_id,'state',v_state,'revision',v_report.revision,'duplicate',false);
    end if;
  end if;
  insert into private.community_operations(user_id,operation_id,command,payload,result) values(v_actor,p_operation_id,p_command,p_payload,v_result);
  return v_result;
end;
$$;
revoke all on function public.community_command(uuid,text,jsonb) from public, anon;
grant execute on function public.community_command(uuid,text,jsonb) to authenticated;

create or replace function public.community_read(
  p_view text, p_id uuid default null, p_kind text default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid:=auth.uid();
  v_is_moderator boolean:=v_actor is not null and private.community_is_moderator(v_actor);
  v_submission public.submissions%rowtype;
  v_review public.reviews%rowtype;
  v_report public.reports%rowtype;
  v_result jsonb;
begin
  if p_view = 'home' then
    if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
    return jsonb_build_object(
      'submissions', coalesce((
        select jsonb_agg(item order by created_at desc) from (
          select s.created_at, jsonb_build_object(
            'kind','submission','id',s.id,'submission_type',s.submission_type,'target_place_id',s.target_place_id,
            'proposed_fields',s.proposed_fields,'longitude',case when s.proposed_location is null then null else extensions.st_x(s.proposed_location::extensions.geometry) end,
            'latitude',case when s.proposed_location is null then null else extensions.st_y(s.proposed_location::extensions.geometry) end,
            'evidence',s.evidence,'reason',s.reason,'state',s.workflow_state,'revision',s.revision,
            'base_updated_at',s.base_updated_at,'base_snapshot',s.base_snapshot,
            'is_stale',s.submission_type='place_correction' and s.base_snapshot is distinct from private.community_place_snapshot(s.target_place_id),
            'author_feedback',s.author_message,'created_at',s.created_at,'is_owner',true,
            'support_count',(select count(*) from public.submission_votes where submission_id=s.id and vote_type='support'),
            'challenge_count',(select count(*) from public.submission_votes where submission_id=s.id and vote_type='challenge'),
            'my_vote',(select jsonb_build_object('vote_type',vote_type,'revision',revision) from public.submission_votes where submission_id=s.id and user_id=v_actor)
          ) item from public.submissions s where s.author_id=v_actor order by s.created_at desc limit 50
        ) own_submissions
      ),'[]'::jsonb),
      'proposals', coalesce((
        select jsonb_agg(item order by created_at desc) from (
          select s.created_at, jsonb_build_object(
            'kind','submission','id',s.id,'submission_type',s.submission_type,'target_place_id',null,
            'proposed_fields',jsonb_build_object('name',s.proposed_fields->>'name','category',s.proposed_fields->>'category','editorial_summary',s.proposed_fields->>'editorial_summary','official_address',s.proposed_fields->>'official_address','operating_status',s.proposed_fields->>'operating_status'),
            'longitude',extensions.st_x(s.proposed_location::extensions.geometry),'latitude',extensions.st_y(s.proposed_location::extensions.geometry),
            'evidence',s.evidence,'reason',s.reason,'state',s.workflow_state,'revision',s.revision,
            'base_updated_at',null,'base_snapshot',null,'is_stale',false,'author_feedback',null,'created_at',s.created_at,'is_owner',false,
            'support_count',(select count(*) from public.submission_votes where submission_id=s.id and vote_type='support'),
            'challenge_count',(select count(*) from public.submission_votes where submission_id=s.id and vote_type='challenge'),
            'my_vote',(select jsonb_build_object('vote_type',vote_type,'revision',revision) from public.submission_votes where submission_id=s.id and user_id=v_actor)
          ) item from public.submissions s where s.author_id<>v_actor and s.submission_type='new_place' and s.workflow_state='under_review' order by s.created_at desc limit 50
        ) proposals
      ),'[]'::jsonb),
      'reviews', coalesce((
        select jsonb_agg(item order by created_at desc) from (
          select r.created_at, jsonb_build_object('kind','review','id',r.id,'place_id',r.place_id,'place_name',p.canonical_name,
            'author_name',(select display_name from public.profiles where id=r.author_id),'assessment',case r.overall_value when 1 then 'Worth the visit' when 0.5 then 'Mixed' else 'Not for me' end,
            'body',coalesce(r.body,''),'visit_context',r.visit_context,'visited_on',r.visited_on,'traits',coalesce((select jsonb_object_agg(dimension_key,value) from public.review_traits where review_id=r.id),'{}'::jsonb),
            'state',r.moderation_state,'revision',r.revision,'created_at',r.created_at,'is_owner',true) item
          from public.reviews r join public.places p on p.id=r.place_id where r.author_id=v_actor order by r.created_at desc limit 50
        ) own_reviews
      ),'[]'::jsonb),
      'reports', coalesce((select jsonb_agg(jsonb_build_object('kind','report','id',id,'target_type',target_type,'target_id',target_id,'reason',reason,'details',details,'state',state,'revision',revision,'created_at',created_at) order by created_at desc) from (select * from public.reports where reporter_id=v_actor order by created_at desc limit 50) own_reports),'[]'::jsonb),
      'is_moderator',v_is_moderator
    );
  end if;
  if p_view='place' then
    if not exists(select 1 from public.places where id=p_id and publication_state='published' and moderation_state='approved' and verification_status='verified' and operating_status <> 'permanently_closed') then raise exception 'Place unavailable' using errcode='P0002'; end if;
    return jsonb_build_object('sample_count',(select count(*) from public.reviews where place_id=p_id and moderation_state='published'),'reviews',coalesce((select jsonb_agg(jsonb_build_object('kind','review','id',r.id,'place_id',r.place_id,'place_name',(select canonical_name from public.places where id=r.place_id),'author_name',(select display_name from public.profiles where id=r.author_id),'assessment',case r.overall_value when 1 then 'Worth the visit' when 0.5 then 'Mixed' else 'Not for me' end,'body',coalesce(r.body,''),'visit_context',r.visit_context,'visited_on',r.visited_on,'traits',coalesce((select jsonb_object_agg(dimension_key,value) from public.review_traits where review_id=r.id),'{}'::jsonb),'state','published','revision',r.revision,'created_at',r.created_at,'is_owner',coalesce(r.author_id=v_actor,false)) order by r.created_at desc) from (select * from public.reviews where place_id=p_id and moderation_state='published' order by created_at desc limit 20) r),'[]'::jsonb));
  elsif p_view='submission' and v_actor is not null then
    select * into v_submission from public.submissions where id=p_id;
    if not found or not (v_submission.author_id=v_actor or v_is_moderator or (v_submission.submission_type='new_place' and v_submission.workflow_state='under_review')) then return null; end if;
    return jsonb_build_object('kind','submission','id',v_submission.id,'submission_type',v_submission.submission_type,'target_place_id',case when v_submission.author_id=v_actor or v_is_moderator then v_submission.target_place_id else null end,'proposed_fields',case when v_submission.author_id=v_actor or v_is_moderator then v_submission.proposed_fields else jsonb_build_object('name',v_submission.proposed_fields->>'name','category',v_submission.proposed_fields->>'category','editorial_summary',v_submission.proposed_fields->>'editorial_summary','official_address',v_submission.proposed_fields->>'official_address','operating_status',v_submission.proposed_fields->>'operating_status') end,'longitude',case when v_submission.proposed_location is null then null else extensions.st_x(v_submission.proposed_location::extensions.geometry) end,'latitude',case when v_submission.proposed_location is null then null else extensions.st_y(v_submission.proposed_location::extensions.geometry) end,'evidence',v_submission.evidence,'reason',v_submission.reason,'state',v_submission.workflow_state,'revision',v_submission.revision,'base_updated_at',case when v_submission.author_id=v_actor or v_is_moderator then v_submission.base_updated_at else null end,'base_snapshot',case when v_submission.author_id=v_actor or v_is_moderator then v_submission.base_snapshot else null end,'is_stale',v_submission.submission_type='place_correction' and v_submission.base_snapshot is distinct from private.community_place_snapshot(v_submission.target_place_id),'author_feedback',case when v_submission.author_id=v_actor then v_submission.author_message else null end,'created_at',v_submission.created_at,'is_owner',v_submission.author_id=v_actor,'support_count',(select count(*) from public.submission_votes where submission_id=v_submission.id and vote_type='support'),'challenge_count',(select count(*) from public.submission_votes where submission_id=v_submission.id and vote_type='challenge'),'my_vote',(select jsonb_build_object('vote_type',vote_type,'revision',revision) from public.submission_votes where submission_id=v_submission.id and user_id=v_actor));
  elsif p_view='moderation' and v_is_moderator then
    return jsonb_build_object('items',coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'title',title,'state',state,'revision',revision,'created_at',created_at) order by created_at desc) from (select s.id,'submission'::text kind,coalesce(s.proposed_fields->>'name','Correction') title,s.workflow_state state,s.revision,s.created_at from public.submissions s where s.workflow_state in ('submitted','under_review','needs_changes') union all select r.id,'review',p.canonical_name,r.moderation_state,r.revision,r.created_at from public.reviews r join public.places p on p.id=r.place_id where r.moderation_state in ('pending','hidden') union all select report.id,'report',report.target_type||' report',report.state,report.revision,report.created_at from public.reports report where report.state in ('open','under_review') order by created_at desc limit 100) queue),'[]'::jsonb));
  elsif p_view='moderation_item' and v_is_moderator and p_kind in ('submission','review','report') then
    if p_kind='submission' then select * into v_submission from public.submissions where id=p_id; if not found then return null; end if;
      return jsonb_build_object('item',(select public.community_read('submission',p_id,null)),'author_name',(select display_name from public.profiles where id=v_submission.author_id),'current_place',case when v_submission.target_place_id is null then null else (select jsonb_build_object('id',id,'name',canonical_name,'category',category,'editorial_summary',editorial_summary,'official_address',official_address,'operating_status',operating_status,'updated_at',updated_at,'longitude',extensions.st_x(location::extensions.geometry),'latitude',extensions.st_y(location::extensions.geometry)) from public.places where id=v_submission.target_place_id) end,'history',private.community_moderation_history(p_kind,p_id));
    elsif p_kind='review' then
      select * into v_review from public.reviews where id=p_id; if not found then return null; end if;
      return jsonb_build_object('item',jsonb_build_object('kind','review','id',v_review.id,'place_id',v_review.place_id,'place_name',(select canonical_name from public.places where id=v_review.place_id),'author_name',(select display_name from public.profiles where id=v_review.author_id),'assessment',case v_review.overall_value when 1 then 'Worth the visit' when 0.5 then 'Mixed' else 'Not for me' end,'body',coalesce(v_review.body,''),'visit_context',v_review.visit_context,'visited_on',v_review.visited_on,'traits',coalesce((select jsonb_object_agg(dimension_key,value) from public.review_traits where review_id=v_review.id),'{}'::jsonb),'state',v_review.moderation_state,'revision',v_review.revision,'created_at',v_review.created_at,'is_owner',v_review.author_id=v_actor),'author_name',(select display_name from public.profiles where id=v_review.author_id),'current_place',(select jsonb_build_object('id',id,'name',canonical_name,'category',category,'editorial_summary',editorial_summary,'official_address',official_address,'operating_status',operating_status,'updated_at',updated_at,'longitude',extensions.st_x(location::extensions.geometry),'latitude',extensions.st_y(location::extensions.geometry)) from public.places where id=v_review.place_id),'history',private.community_moderation_history(p_kind,p_id));
    elsif p_kind='report' then
      select * into v_report from public.reports where id=p_id; if not found then return null; end if;
      return jsonb_build_object('item',jsonb_build_object('kind','report','id',v_report.id,'target_type',v_report.target_type,'target_id',v_report.target_id,'reason',v_report.reason,'details',v_report.details,'state',v_report.state,'revision',v_report.revision,'created_at',v_report.created_at),'author_name',(select display_name from public.profiles where id=v_report.reporter_id),'current_place',private.community_report_target_context(v_report.target_type,v_report.target_id),'history',private.community_moderation_history(p_kind,p_id));
    end if;
  end if;
  raise exception 'Community view unavailable' using errcode='42501';
end;
$$;
revoke all on function public.community_read(text,uuid,text) from public;
grant execute on function public.community_read(text,uuid,text) to anon, authenticated;
