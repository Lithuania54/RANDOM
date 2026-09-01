-- Canonical places, public presentation metadata, and private source provenance.

create table public.places (
  id uuid primary key,
  stable_key text not null unique
    check (stable_key ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  canonical_name text not null check (char_length(btrim(canonical_name)) between 2 and 160),
  editorial_summary text not null check (char_length(btrim(editorial_summary)) between 20 and 700),
  location extensions.geography(Point, 4326) not null,
  category text not null
    check (category in ('art', 'architecture', 'culture', 'food', 'history', 'nature', 'viewpoint', 'walk')),
  neighborhood text not null check (char_length(btrim(neighborhood)) between 2 and 120),
  official_address text not null check (char_length(btrim(official_address)) between 3 and 240),
  price_context text not null
    check (price_context in ('free', 'low', 'moderate', 'varies', 'verify')),
  time_context text not null
    check (time_context in ('anytime', 'daylight', 'evening', 'scheduled')),
  time_zone text not null default 'Europe/Vilnius',
  operating_status text not null default 'active'
    check (operating_status in ('active', 'temporarily_closed', 'permanently_closed')),
  publication_state text not null default 'draft'
    check (publication_state in ('draft', 'published', 'archived')),
  moderation_state text not null default 'pending'
    check (moderation_state in ('pending', 'approved', 'rejected')),
  provenance_class text not null
    check (provenance_class in ('curated', 'community', 'sourced', 'hybrid')),
  verification_status text not null default 'needs_review'
    check (verification_status in ('verified', 'needs_review', 'unverified')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (verification_status <> 'verified' or verified_at is not null),
  check (publication_state <> 'published' or moderation_state = 'approved'),
  check (publication_state <> 'published' or verification_status = 'verified')
);

create table public.place_traits (
  place_id uuid not null references public.places (id) on delete cascade,
  trait_id uuid not null references public.trait_definitions (id),
  value numeric(4, 3) not null check (value between 0 and 1),
  confidence numeric(4, 3) check (confidence is null or confidence between 0 and 1),
  origin text not null check (origin in ('curated', 'source_rule', 'community', 'model')),
  rule_version text not null check (char_length(btrim(rule_version)) > 0),
  evidence_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (place_id, trait_id)
);

create table public.place_tags (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  tag text not null check (tag ~ '^[a-z0-9]+(?:[-_][a-z0-9]+)*$'),
  origin text not null check (origin in ('controlled', 'editorial', 'source', 'community')),
  created_at timestamptz not null default now(),
  unique (place_id, tag, origin)
);

create table public.place_photos (
  id uuid primary key,
  place_id uuid not null references public.places (id) on delete cascade,
  asset_path text,
  licensed_url text,
  rights_owner text not null check (char_length(btrim(rights_owner)) > 0),
  license_code text not null check (char_length(btrim(license_code)) > 0),
  source_url text not null check (source_url ~ '^https?://'),
  alt_text text not null check (char_length(btrim(alt_text)) between 12 and 300),
  width_px integer check (width_px is null or width_px > 0),
  height_px integer check (height_px is null or height_px > 0),
  focal_x_percent numeric(5, 2) check (focal_x_percent is null or focal_x_percent between 0 and 100),
  focal_y_percent numeric(5, 2) check (focal_y_percent is null or focal_y_percent between 0 and 100),
  display_order integer not null default 0 check (display_order >= 0),
  is_exact_place boolean not null default false,
  moderation_state text not null default 'pending'
    check (moderation_state in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((asset_path is not null) <> (licensed_url is not null)),
  check ((width_px is null) = (height_px is null)),
  unique (place_id, display_order)
);

create table public.opening_periods (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  day_of_week smallint check (day_of_week between 0 and 6),
  effective_dates daterange,
  opens_at time,
  closes_at time,
  is_exception boolean not null default false,
  is_closed boolean not null default false,
  source_url text check (source_url is null or source_url ~ '^https?://'),
  observed_at timestamptz,
  created_at timestamptz not null default now(),
  check (day_of_week is not null or effective_dates is not null),
  check (
    (is_closed and opens_at is null and closes_at is null)
    or (not is_closed and opens_at is not null and closes_at is not null)
  )
);

create table private.place_sources (
  id uuid primary key,
  provider text not null check (provider ~ '^[a-z0-9]+(?:[-_][a-z0-9]+)*$'),
  source_record_id text not null check (char_length(btrim(source_record_id)) > 0),
  source_url text check (source_url is null or source_url ~ '^https?://'),
  license_code text,
  attribution_text text not null check (char_length(btrim(attribution_text)) > 0),
  source_release text,
  raw_confidence numeric(4, 3) check (raw_confidence is null or raw_confidence between 0 and 1),
  imported_at timestamptz not null,
  observed_at timestamptz,
  operating_state text,
  normalized_payload_hash text not null check (normalized_payload_hash ~ '^[0-9a-f]{64}$'),
  source_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, source_record_id)
);

create table private.place_source_links (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references private.place_sources (id),
  place_id uuid not null references public.places (id),
  match_method text not null
    check (match_method in ('curated_seed', 'provider_id', 'spatial_name', 'manual_review')),
  confidence numeric(4, 3) check (confidence is null or confidence between 0 and 1),
  match_evidence text not null check (char_length(btrim(match_evidence)) > 0),
  reviewed_by uuid references auth.users (id),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  created_at timestamptz not null default now(),
  check (valid_to is null or valid_to > valid_from),
  unique (source_id, place_id, valid_from)
);

create table ingest.seed_place_candidates (
  stable_seed_id text primary key check (stable_seed_id ~ '^vno-[0-9]{3}$'),
  audit_status text not null check (audit_status in ('verified', 'needs_review', 'unverified')),
  canonical_place_id uuid unique references public.places (id),
  fixture_slug text not null,
  fixture_name text not null,
  longitude double precision not null check (longitude between -180 and 180),
  latitude double precision not null check (latitude between -90 and 90),
  coordinate_source text not null,
  primary_source_url text not null check (primary_source_url ~ '^https?://'),
  secondary_source_url text not null check (secondary_source_url ~ '^https?://'),
  audited_at date,
  fixture_payload_hash text not null check (fixture_payload_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  check ((audit_status = 'verified') = (canonical_place_id is not null)),
  check ((audit_status = 'verified') = (audited_at is not null))
);

revoke all on table public.places, public.place_traits, public.place_tags,
  public.place_photos, public.opening_periods from anon, authenticated;
grant select on table public.places, public.place_traits, public.place_tags,
  public.place_photos, public.opening_periods to anon, authenticated;
grant all on table public.places, public.place_traits, public.place_tags,
  public.place_photos, public.opening_periods to service_role;
grant all on table private.place_sources, private.place_source_links,
  ingest.seed_place_candidates to service_role;

alter table public.places enable row level security;
alter table public.place_traits enable row level security;
alter table public.place_tags enable row level security;
alter table public.place_photos enable row level security;
alter table public.opening_periods enable row level security;

create policy places_published_read
  on public.places for select to anon, authenticated
  using (
    publication_state = 'published'
    and moderation_state = 'approved'
    and verification_status = 'verified'
    and operating_status <> 'permanently_closed'
  );

create policy place_traits_for_visible_places
  on public.place_traits for select to anon, authenticated
  using (exists (
    select 1 from public.places
    where public.places.id = place_traits.place_id
  ));

create policy place_tags_for_visible_places
  on public.place_tags for select to anon, authenticated
  using (exists (
    select 1 from public.places
    where public.places.id = place_tags.place_id
  ));

create policy place_photos_for_visible_places
  on public.place_photos for select to anon, authenticated
  using (
    moderation_state = 'approved'
    and exists (
      select 1 from public.places
      where public.places.id = place_photos.place_id
    )
  );

create policy opening_periods_for_visible_places
  on public.opening_periods for select to anon, authenticated
  using (exists (
    select 1 from public.places
    where public.places.id = opening_periods.place_id
  ));

revoke all on table private.place_sources, private.place_source_links,
  ingest.seed_place_candidates from public, anon, authenticated;
