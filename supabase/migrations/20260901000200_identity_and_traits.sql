-- Public identity projection, private settings, and normalized taste traits.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  avatar_path text,
  contributor_status text not null default 'member'
    check (contributor_status in ('member', 'trusted', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public profile projection only. Locale and onboarding data live in profile_settings.';

create table public.profile_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  home_locale text check (home_locale is null or char_length(home_locale) between 2 and 35),
  onboarding_state text not null default 'not_started'
    check (onboarding_state in ('not_started', 'in_progress', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trait_definitions (
  id uuid primary key,
  stable_key text not null unique
    check (stable_key ~ '^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$'),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  description text not null check (char_length(btrim(description)) between 1 and 280),
  polarity smallint not null default 1 check (polarity in (-1, 1)),
  vocabulary_version text not null check (char_length(btrim(vocabulary_version)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid not null references public.profiles (id) on delete cascade,
  trait_id uuid not null references public.trait_definitions (id),
  value numeric(4, 3) not null check (value between -1 and 1),
  confidence numeric(4, 3) check (confidence is null or confidence between 0 and 1),
  source text not null check (source in ('onboarding', 'manual', 'behavior')),
  rule_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, trait_id)
);

revoke all on table public.profiles, public.profile_settings,
  public.trait_definitions, public.user_preferences from anon, authenticated;
grant select on table public.profiles, public.trait_definitions to anon, authenticated;
grant insert, update on table public.profiles, public.profile_settings,
  public.user_preferences to authenticated;
grant select, delete on table public.profile_settings, public.user_preferences to authenticated;
grant all on table public.profiles, public.profile_settings,
  public.trait_definitions, public.user_preferences to service_role;

alter table public.profiles enable row level security;
alter table public.profile_settings enable row level security;
alter table public.trait_definitions enable row level security;
alter table public.user_preferences enable row level security;

create policy profiles_public_read
  on public.profiles for select to anon, authenticated using (true);
create policy profiles_owner_insert
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) is not null and (select auth.uid()) = id);
create policy profiles_owner_update
  on public.profiles for update to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy profile_settings_owner_select
  on public.profile_settings for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);
create policy profile_settings_owner_insert
  on public.profile_settings for insert to authenticated
  with check ((select auth.uid()) is not null and (select auth.uid()) = user_id);
create policy profile_settings_owner_update
  on public.profile_settings for update to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy trait_definitions_public_read
  on public.trait_definitions for select to anon, authenticated
  using (is_active);

create policy user_preferences_owner_select
  on public.user_preferences for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);
create policy user_preferences_owner_insert
  on public.user_preferences for insert to authenticated
  with check ((select auth.uid()) is not null and (select auth.uid()) = user_id);
create policy user_preferences_owner_update
  on public.user_preferences for update to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy user_preferences_owner_delete
  on public.user_preferences for delete to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);
