-- Stage 12 closes inherited raw-table mutation paths and puts bounded wrappers around
-- browser-callable workflow functions. Existing functions are retained privately so
-- historical behavior remains replayable while the public boundary becomes stricter.

revoke insert, update, delete on table public.profile_settings,
  public.user_preferences from authenticated;
revoke insert on table public.user_place_interactions from authenticated;

revoke select on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
drop policy if exists profiles_public_read on public.profiles;
create policy profiles_owner_read on public.profiles for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = id);

create or replace function private.stage12_json_has_only(
  p_value jsonb,
  p_allowed text[]
) returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_value) = 'object'
    and not exists (
      select 1 from jsonb_object_keys(p_value) as key
      where not (key = any (p_allowed))
    );
$$;
revoke all on function private.stage12_json_has_only(jsonb,text[])
  from public, anon, authenticated;

alter function public.collection_command(uuid,text,jsonb) set schema private;
revoke all on function private.collection_command(uuid,text,jsonb)
  from public, anon, authenticated;

create function public.collection_command(
  p_operation_id uuid,
  p_command text,
  p_payload jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allowed text[];
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object'
    or octet_length(p_payload::text) > 16384 then
    raise exception 'Invalid collection command' using errcode = '22023';
  end if;
  v_allowed := case p_command
    when 'create' then array['title','description','cover_treatment','visibility']
    when 'metadata' then array['collection_id','expected_revision','title','description','cover_treatment','visibility']
    when 'add' then array['collection_id','expected_revision','place_id','place_key','note']
    when 'remove' then array['collection_id','expected_revision','place_id']
    when 'reorder' then array['collection_id','expected_revision','place_ids','place_keys']
    when 'archive' then array['collection_id','expected_revision']
    else null
  end;
  if v_allowed is null or not private.stage12_json_has_only(p_payload, v_allowed) then
    raise exception 'Unsupported collection payload' using errcode = '22023';
  end if;
  return private.collection_command(p_operation_id, p_command, p_payload);
end;
$$;
revoke all on function public.collection_command(uuid,text,jsonb) from public, anon;
grant execute on function public.collection_command(uuid,text,jsonb)
  to authenticated, service_role;

alter function public.route_command(uuid,text,jsonb) set schema private;
revoke all on function private.route_command(uuid,text,jsonb)
  from public, anon, authenticated;

create function public.route_command(
  p_operation_id uuid,
  p_command text,
  p_payload jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allowed text[];
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object'
    or octet_length(p_payload::text) > 16384 then
    raise exception 'Invalid route command' using errcode = '22023';
  end if;
  v_allowed := case p_command
    when 'create' then array['title','summary','mode']
    when 'metadata' then array['route_id','expected_revision','title','summary','mode','expected_duration_minutes','expected_distance_m','estimate_note']
    when 'path' then array['route_id','expected_revision','path_coordinates']
    when 'point_add' then array['route_id','expected_revision','place_id','place_key','longitude','latitude','label','stop_note','dwell_minutes']
    when 'point_remove' then array['route_id','expected_revision','point_id']
    when 'point_reorder' then array['route_id','expected_revision','point_ids']
    when 'archive' then array['route_id','expected_revision']
    else null
  end;
  if v_allowed is null or not private.stage12_json_has_only(p_payload, v_allowed) then
    raise exception 'Unsupported route payload' using errcode = '22023';
  end if;
  return private.route_command(p_operation_id, p_command, p_payload);
end;
$$;
revoke all on function public.route_command(uuid,text,jsonb) from public, anon;
grant execute on function public.route_command(uuid,text,jsonb)
  to authenticated, service_role;

alter function public.community_command(uuid,text,jsonb) set schema private;
revoke all on function private.community_command(uuid,text,jsonb)
  from public, anon, authenticated;
create function public.community_command(
  p_operation_id uuid,
  p_command text,
  p_payload jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 13));
  return private.community_command(p_operation_id, p_command, p_payload);
end;
$$;
revoke all on function public.community_command(uuid,text,jsonb) from public, anon;
grant execute on function public.community_command(uuid,text,jsonb) to authenticated;

alter function public.save_onboarding_answer(text,text,text,text,text,bigint,uuid,jsonb)
  set schema private;
alter function public.set_onboarding_state(text,text,text,bigint,uuid)
  set schema private;
alter function public.reset_onboarding(bigint,uuid)
  set schema private;
revoke all on function private.save_onboarding_answer(text,text,text,text,text,bigint,uuid,jsonb),
  private.set_onboarding_state(text,text,text,bigint,uuid),
  private.reset_onboarding(bigint,uuid) from public, anon, authenticated;

create function public.save_onboarding_answer(
  p_onboarding_version text,
  p_question_id text,
  p_answer_key text,
  p_current_question_id text,
  p_state text,
  p_expected_revision bigint,
  p_operation_id uuid,
  p_preferences jsonb
) returns table (new_revision bigint, was_duplicate boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if octet_length(coalesce(p_preferences, '[]'::jsonb)::text) > 16384 then
    raise exception 'invalid onboarding answer payload' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 14));
  return query select * from private.save_onboarding_answer(
    p_onboarding_version,p_question_id,p_answer_key,p_current_question_id,p_state,
    p_expected_revision,p_operation_id,p_preferences
  );
end;
$$;

create function public.set_onboarding_state(
  p_onboarding_version text,
  p_state text,
  p_current_question_id text,
  p_expected_revision bigint,
  p_operation_id uuid
) returns table (new_revision bigint, was_duplicate boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 14));
  return query select * from private.set_onboarding_state(
    p_onboarding_version,p_state,p_current_question_id,p_expected_revision,p_operation_id
  );
end;
$$;

create function public.reset_onboarding(
  p_expected_revision bigint,
  p_operation_id uuid
) returns table (new_revision bigint, was_duplicate boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 14));
  return query select * from private.reset_onboarding(p_expected_revision,p_operation_id);
end;
$$;
revoke all on function public.save_onboarding_answer(text,text,text,text,text,bigint,uuid,jsonb),
  public.set_onboarding_state(text,text,text,bigint,uuid),
  public.reset_onboarding(bigint,uuid) from public, anon;
grant execute on function public.save_onboarding_answer(text,text,text,text,text,bigint,uuid,jsonb),
  public.set_onboarding_state(text,text,text,bigint,uuid),
  public.reset_onboarding(bigint,uuid) to authenticated, service_role;

create function public.record_recommendation_event(
  p_operation_id text,
  p_event_name text,
  p_stable_key text,
  p_session_id uuid,
  p_lens_key text,
  p_rank_position integer,
  p_ranking_version text,
  p_exploration boolean,
  p_qualitative_match text,
  p_reason_codes text[]
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_place_id uuid;
  v_prior uuid;
  v_result jsonb;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_operation_id is null or char_length(p_operation_id) not between 1 and 220
    or p_operation_id !~ '^[A-Za-z0-9:_-]+$'
    or p_event_name not in ('discovery_impression','discovery_opened','discovery_dismissed')
    or p_stable_key !~ '^vno-[0-9]{3}$'
    or p_session_id is null
    or p_lens_key not in ('for-you','strange','quiet','outside','tonight','culture','active','surprise')
    or p_rank_position not between 1 and 15
    or p_ranking_version is null or char_length(p_ranking_version) not between 1 and 80
    or p_ranking_version !~ '^[a-z0-9][a-z0-9._-]*$'
    or p_exploration is null
    or p_qualitative_match not in ('strong','worth-a-look','different-direction')
    or coalesce(array_length(p_reason_codes,1),0) not between 1 and 3
    or exists (
      select 1 from unnest(p_reason_codes) reason
      where reason not in ('taste_trait_match','lens_trait_fit','nearby_distance',
        'curated_evidence','novel_direction','recently_less_seen','behavior_signal')
    ) then
    raise exception 'Invalid recommendation event' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_actor::text, 15));
  select id into v_prior from public.user_place_interactions
    where user_id=v_actor and idempotency_key=p_operation_id;
  if found then return jsonb_build_object('accepted',true,'duplicate',true); end if;

  if (select count(*) from public.user_place_interactions
      where user_id=v_actor
        and event_name in ('discovery_impression','discovery_opened','discovery_dismissed')
        and occurred_at >= clock_timestamp() - interval '1 minute') >= 120
    or (select count(*) from public.user_place_interactions
      where user_id=v_actor
        and event_name in ('discovery_impression','discovery_opened','discovery_dismissed')
        and occurred_at >= date_trunc('day',clock_timestamp())) >= 2000 then
    raise exception 'Recommendation event rate limit reached' using errcode='P0001';
  end if;

  select id into v_place_id from public.places
    where stable_key=p_stable_key and private.stage11_visible_place(id);
  if not found then raise exception 'Discovery unavailable' using errcode='P0002'; end if;

  insert into public.user_place_interactions(
    user_id,place_id,event_name,session_id,lens_key,rank_position,ranking_version,
    coarse_context,privacy_safe_metadata,metadata_version,idempotency_key
  ) values (
    v_actor,v_place_id,p_event_name,p_session_id,p_lens_key,p_rank_position,
    p_ranking_version,
    '{"city":"vilnius","location_precision":"city-centre-anchor"}'::jsonb,
    jsonb_build_object('exploration',p_exploration,'qualitative_match',p_qualitative_match,
      'reason_codes',to_jsonb(p_reason_codes)),1,p_operation_id
  );
  v_result := jsonb_build_object('accepted',true,'duplicate',false);
  return v_result;
end;
$$;
revoke all on function public.record_recommendation_event(
  text,text,text,uuid,text,integer,text,boolean,text,text[]
) from public, anon;
grant execute on function public.record_recommendation_event(
  text,text,text,uuid,text,integer,text,boolean,text,text[]
) to authenticated;

comment on function public.record_recommendation_event(
  text,text,text,uuid,text,integer,text,boolean,text,text[]
) is 'Bounded, idempotent, privacy-minimized ingestion for authenticated ranking events.';
