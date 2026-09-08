-- V1 uses an operator-run deletion workflow. This owner-only preparation function removes
-- user-domain rows that intentionally do not cascade, clears nullable staff references,
-- and leaves auth.users deletion to the Supabase Admin API. Immutable community audit rows
-- remain pseudonymous after identity deletion and require the documented retention review.
create function private.prepare_account_deletion(p_user_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_removed jsonb;
begin
  if p_user_id is null or not exists(select 1 from public.profiles where id=p_user_id) then
    raise exception 'Account not found' using errcode='P0002';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 16));

  select jsonb_build_object(
    'collections',(select count(*) from public.collections where owner_id=p_user_id),
    'routes',(select count(*) from public.routes where owner_id=p_user_id),
    'reviews',(select count(*) from public.reviews where author_id=p_user_id),
    'submissions',(select count(*) from public.submissions where author_id=p_user_id),
    'reports',(select count(*) from public.reports where reporter_id=p_user_id),
    'interactions',(select count(*) from public.user_place_interactions where user_id=p_user_id),
    'retained_audit_rows',(select count(*) from private.community_audit where actor_id=p_user_id)
  ) into v_removed;

  update private.moderator_accounts set granted_by=null where granted_by=p_user_id;
  update private.place_source_links set reviewed_by=null where reviewed_by=p_user_id;
  update public.reports set assigned_moderator_id=null where assigned_moderator_id=p_user_id;
  update public.submissions set assigned_moderator_id=null where assigned_moderator_id=p_user_id;
  update public.events set host_profile_id=null where host_profile_id=p_user_id;
  update public.collection_places set contributor_id=null where contributor_id=p_user_id;

  delete from public.reports where reporter_id=p_user_id
    or (target_type='review' and target_id in (
      select id from public.reviews where author_id=p_user_id
    ))
    or (target_type='submission' and target_id in (
      select id from public.submissions where author_id=p_user_id
    ));
  delete from public.submission_votes where user_id=p_user_id
    or submission_id in (select id from public.submissions where author_id=p_user_id);
  delete from public.reviews where author_id=p_user_id;
  delete from public.submissions where author_id=p_user_id;
  delete from public.user_place_interactions where user_id=p_user_id;
  delete from public.collections where owner_id=p_user_id;
  delete from public.routes where owner_id=p_user_id;
  delete from private.moderator_accounts where user_id=p_user_id;

  return v_removed;
end;
$$;
revoke all on function private.prepare_account_deletion(uuid)
  from public, anon, authenticated, service_role;

comment on function private.prepare_account_deletion(uuid) is
  'Owner-only first phase of the documented V1 account deletion workflow; call for one verified UUID before the Supabase Admin API deletes auth.users.';
