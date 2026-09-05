-- Keep contributor authority database-controlled. Auth creation uses the trusted trigger;
-- ordinary members may only edit presentation fields on their own public profile.
revoke insert, update on table public.profiles from authenticated;
grant update (display_name, avatar_path) on table public.profiles to authenticated;

comment on table public.profiles is
  'Public identity projection. Only trusted database paths set contributor_status; members may edit display_name and avatar_path through owner RLS.';
