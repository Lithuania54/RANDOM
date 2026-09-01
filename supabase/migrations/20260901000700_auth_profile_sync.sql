-- Stage 6 identity synchronization. Auth owns credentials; public owns product identity.

create or replace function private.ensure_auth_profile(
  p_user_id uuid,
  p_display_name text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_display_name text;
begin
  normalized_display_name := nullif(btrim(left(coalesce(p_display_name, ''), 80)), '');

  insert into public.profiles (id, display_name)
  values (p_user_id, coalesce(normalized_display_name, 'Explorer'))
  on conflict (id) do nothing;

  insert into public.profile_settings (user_id, onboarding_state)
  values (p_user_id, 'not_started')
  on conflict (user_id) do nothing;
end;
$$;

revoke all on function private.ensure_auth_profile(uuid, text)
  from public, anon, authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.ensure_auth_profile(
    new.id,
    new.raw_user_meta_data ->> 'display_name'
  );
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user()
  from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

select private.ensure_auth_profile(
  auth_user.id,
  auth_user.raw_user_meta_data ->> 'display_name'
)
from auth.users as auth_user;

comment on function private.ensure_auth_profile(uuid, text) is
  'Idempotently creates the minimal Stage 6 product profile/settings pair for an Auth user.';
comment on function public.handle_new_auth_user() is
  'Auth signup trigger only; browser and API roles have no execute privilege.';
