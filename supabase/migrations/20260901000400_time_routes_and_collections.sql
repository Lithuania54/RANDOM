-- Event, collection, and authored route foundations. No product feature is enabled here.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  host_profile_id uuid references public.profiles (id),
  place_id uuid references public.places (id),
  title text not null check (char_length(btrim(title)) between 2 and 180),
  summary text not null check (char_length(btrim(summary)) between 20 and 700),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue_location extensions.geography(Point, 4326),
  time_zone text not null default 'Europe/Vilnius',
  price_context text check (price_context in ('free', 'low', 'moderate', 'varies', 'verify')),
  booking_url text check (booking_url is null or booking_url ~ '^https?://'),
  source_provider text,
  source_event_id text,
  source_url text check (source_url is null or source_url ~ '^https?://'),
  publication_state text not null default 'draft'
    check (publication_state in ('draft', 'published', 'archived')),
  moderation_state text not null default 'pending'
    check (moderation_state in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (place_id is not null or venue_location is not null),
  check (publication_state <> 'published' or moderation_state = 'approved'),
  unique nulls not distinct (source_provider, source_event_id)
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id),
  title text not null check (char_length(btrim(title)) between 2 and 140),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  cover_treatment text,
  visibility text not null default 'private' check (visibility in ('private', 'unlisted', 'public')),
  status text not null default 'active' check (status in ('active', 'archived', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create table public.collection_places (
  collection_id uuid not null references public.collections (id) on delete cascade,
  place_id uuid not null references public.places (id),
  position integer not null check (position >= 0),
  contributor_id uuid not null references public.profiles (id),
  note text check (note is null or char_length(note) <= 500),
  added_at timestamptz not null default now(),
  primary key (collection_id, place_id),
  unique (collection_id, position)
);

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id),
  title text not null check (char_length(btrim(title)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null check (char_length(btrim(summary)) between 20 and 700),
  mode text not null check (mode in ('walk', 'bike', 'mixed')),
  expected_duration_minutes integer check (expected_duration_minutes is null or expected_duration_minutes > 0),
  expected_distance_m integer check (expected_distance_m is null or expected_distance_m > 0),
  path extensions.geometry(LineString, 4326),
  visibility text not null default 'private' check (visibility in ('private', 'unlisted', 'public')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived', 'removed')),
  moderation_state text not null default 'pending'
    check (moderation_state in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or moderation_state = 'approved')
);

create table public.route_points (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  position integer not null check (position >= 0),
  place_id uuid references public.places (id),
  location extensions.geography(Point, 4326) not null,
  stop_note text check (stop_note is null or char_length(stop_note) <= 500),
  dwell_minutes integer check (dwell_minutes is null or dwell_minutes >= 0),
  created_at timestamptz not null default now(),
  unique (route_id, position)
);

revoke all on table public.events, public.collections, public.collection_places,
  public.routes, public.route_points from anon, authenticated;
grant select on table public.events, public.collections, public.collection_places,
  public.routes, public.route_points to anon, authenticated;
grant insert, update, delete on table public.collections, public.collection_places,
  public.routes, public.route_points to authenticated;
grant all on table public.events, public.collections, public.collection_places,
  public.routes, public.route_points to service_role;

alter table public.events enable row level security;
alter table public.collections enable row level security;
alter table public.collection_places enable row level security;
alter table public.routes enable row level security;
alter table public.route_points enable row level security;

create policy events_published_read
  on public.events for select to anon, authenticated
  using (publication_state = 'published' and moderation_state = 'approved');

create policy collections_visible_or_owned_read
  on public.collections for select to anon, authenticated
  using (
    (visibility = 'public' and status = 'active')
    or ((select auth.uid()) is not null and owner_id = (select auth.uid()))
  );
create policy collections_owner_insert
  on public.collections for insert to authenticated
  with check ((select auth.uid()) is not null and owner_id = (select auth.uid()));
create policy collections_owner_update
  on public.collections for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy collections_owner_delete
  on public.collections for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy collection_places_visible_or_owned_read
  on public.collection_places for select to anon, authenticated
  using (exists (
    select 1 from public.collections
    where public.collections.id = collection_places.collection_id
  ));
create policy collection_places_owner_insert
  on public.collection_places for insert to authenticated
  with check (
    contributor_id = (select auth.uid())
    and exists (
      select 1 from public.collections
      where public.collections.id = collection_places.collection_id
        and public.collections.owner_id = (select auth.uid())
    )
  );
create policy collection_places_owner_update
  on public.collection_places for update to authenticated
  using (exists (
    select 1 from public.collections
    where public.collections.id = collection_places.collection_id
      and public.collections.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.collections
    where public.collections.id = collection_places.collection_id
      and public.collections.owner_id = (select auth.uid())
  ));
create policy collection_places_owner_delete
  on public.collection_places for delete to authenticated
  using (exists (
    select 1 from public.collections
    where public.collections.id = collection_places.collection_id
      and public.collections.owner_id = (select auth.uid())
  ));

create policy routes_public_or_owned_read
  on public.routes for select to anon, authenticated
  using (
    (visibility = 'public' and status = 'published' and moderation_state = 'approved')
    or ((select auth.uid()) is not null and owner_id = (select auth.uid()))
  );
create policy routes_owner_insert
  on public.routes for insert to authenticated
  with check ((select auth.uid()) is not null and owner_id = (select auth.uid()));
create policy routes_owner_update
  on public.routes for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and status <> 'published');
create policy routes_owner_delete
  on public.routes for delete to authenticated
  using (owner_id = (select auth.uid()) and status <> 'published');

create policy route_points_visible_or_owned_read
  on public.route_points for select to anon, authenticated
  using (exists (
    select 1 from public.routes
    where public.routes.id = route_points.route_id
  ));
create policy route_points_owner_insert
  on public.route_points for insert to authenticated
  with check (exists (
    select 1 from public.routes
    where public.routes.id = route_points.route_id
      and public.routes.owner_id = (select auth.uid())
      and public.routes.status <> 'published'
  ));
create policy route_points_owner_update
  on public.route_points for update to authenticated
  using (exists (
    select 1 from public.routes
    where public.routes.id = route_points.route_id
      and public.routes.owner_id = (select auth.uid())
      and public.routes.status <> 'published'
  ))
  with check (exists (
    select 1 from public.routes
    where public.routes.id = route_points.route_id
      and public.routes.owner_id = (select auth.uid())
      and public.routes.status <> 'published'
  ));
create policy route_points_owner_delete
  on public.route_points for delete to authenticated
  using (exists (
    select 1 from public.routes
    where public.routes.id = route_points.route_id
      and public.routes.owner_id = (select auth.uid())
      and public.routes.status <> 'published'
  ));
