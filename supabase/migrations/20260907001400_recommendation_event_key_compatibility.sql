-- The application idempotency key includes the dotted ranking version. Keep the boundary
-- strict while accepting that documented character.
create or replace function public.record_recommendation_event(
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
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_operation_id is null or char_length(p_operation_id) not between 1 and 220
    or p_operation_id !~ '^[A-Za-z0-9:_.-]+$'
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
  return jsonb_build_object('accepted',true,'duplicate',false);
end;
$$;
