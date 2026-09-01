-- Query indexes and compact, bounded spatial candidate RPCs.

create index places_location_gist
  on public.places using gist (location);
create index places_discoverable_location_gist
  on public.places using gist (location)
  where publication_state = 'published'
    and moderation_state = 'approved'
    and verification_status = 'verified'
    and operating_status <> 'permanently_closed';
create index places_discoverable_category_idx
  on public.places (category, stable_key)
  where publication_state = 'published'
    and moderation_state = 'approved'
    and verification_status = 'verified'
    and operating_status <> 'permanently_closed';
create index place_traits_trait_place_idx
  on public.place_traits (trait_id, place_id);
create index place_photos_place_order_idx
  on public.place_photos (place_id, display_order)
  where moderation_state = 'approved';
create index events_time_range_gist
  on public.events using gist (tstzrange(starts_at, ends_at, '[)'));
create index events_venue_location_gist
  on public.events using gist (venue_location)
  where venue_location is not null;
create index routes_path_gist
  on public.routes using gist (path)
  where path is not null;
create index route_points_location_gist
  on public.route_points using gist (location);
create index user_place_interactions_user_time_idx
  on public.user_place_interactions (user_id, occurred_at desc);
create index submissions_workflow_idx
  on public.submissions (workflow_state, created_at);
create index reports_state_idx
  on public.reports (state, created_at);
create index place_source_links_place_idx
  on private.place_source_links (place_id, valid_from desc);

create or replace function public.discoveries_near(
  p_longitude double precision,
  p_latitude double precision,
  p_radius_m integer default 5000,
  p_result_limit integer default 40
)
returns table (
  id text,
  canonical_id uuid,
  slug text,
  name text,
  category text,
  neighborhood text,
  longitude double precision,
  latitude double precision,
  official_address text,
  editorial_summary text,
  price_context text,
  time_context text,
  verification_status text,
  verified_at timestamptz,
  coordinate_source text,
  source_url text,
  secondary_source_url text,
  traits text[],
  photo_asset_path text,
  photo_alt_text text,
  photo_rights_owner text,
  photo_license_code text,
  photo_source_url text,
  photo_exact_place boolean,
  photo_focal_x_percent numeric,
  photo_focal_y_percent numeric,
  distance_m double precision
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  query_point extensions.geography(Point, 4326);
begin
  if p_longitude is null or p_longitude not between -180 and 180 then
    raise exception 'longitude must be between -180 and 180' using errcode = '22023';
  end if;
  if p_latitude is null or p_latitude not between -90 and 90 then
    raise exception 'latitude must be between -90 and 90' using errcode = '22023';
  end if;
  if p_radius_m is null or p_radius_m not between 50 and 50000 then
    raise exception 'radius_m must be between 50 and 50000' using errcode = '22023';
  end if;
  if p_result_limit is null or p_result_limit not between 1 and 100 then
    raise exception 'result_limit must be between 1 and 100' using errcode = '22023';
  end if;

  query_point := extensions.st_setsrid(
    extensions.st_makepoint(p_longitude, p_latitude), 4326
  )::extensions.geography;

  return query
  select
    p.stable_key,
    p.id,
    p.slug,
    p.canonical_name,
    p.category,
    p.neighborhood,
    extensions.st_x(p.location::extensions.geometry),
    extensions.st_y(p.location::extensions.geometry),
    p.official_address,
    p.editorial_summary,
    p.price_context,
    p.time_context,
    p.verification_status,
    p.verified_at,
    sources.coordinate_source,
    sources.primary_url,
    sources.secondary_url,
    coalesce(trait_rows.traits, array[]::text[]),
    photo.asset_path,
    photo.alt_text,
    photo.rights_owner,
    photo.license_code,
    photo.source_url,
    photo.is_exact_place,
    photo.focal_x_percent,
    photo.focal_y_percent,
    extensions.st_distance(p.location, query_point)
  from public.places as p
  left join lateral (
    select array_agg(td.stable_key order by td.stable_key) as traits
    from public.place_traits as pt
    join public.trait_definitions as td on td.id = pt.trait_id
    where pt.place_id = p.id
  ) as trait_rows on true
  left join lateral (
    select pp.asset_path, pp.alt_text, pp.rights_owner, pp.license_code,
      pp.source_url, pp.is_exact_place, pp.focal_x_percent, pp.focal_y_percent
    from public.place_photos as pp
    where pp.place_id = p.id and pp.moderation_state = 'approved'
    order by pp.display_order
    limit 1
  ) as photo on true
  left join lateral (
    select
      max(ps.source_notes) filter (where ps.provider = 'audit_primary') as coordinate_source,
      max(ps.source_url) filter (where ps.provider = 'audit_primary') as primary_url,
      max(ps.source_url) filter (where ps.provider = 'openstreetmap') as secondary_url
    from private.place_source_links as psl
    join private.place_sources as ps on ps.id = psl.source_id
    where psl.place_id = p.id and psl.valid_to is null
  ) as sources on true
  where p.publication_state = 'published'
    and p.moderation_state = 'approved'
    and p.verification_status = 'verified'
    and p.operating_status <> 'permanently_closed'
    and extensions.st_dwithin(p.location, query_point, p_radius_m)
  order by p.location operator(extensions.<->) query_point, p.stable_key
  limit p_result_limit;
end;
$$;

create or replace function public.discoveries_in_view(
  p_west double precision,
  p_south double precision,
  p_east double precision,
  p_north double precision,
  p_result_limit integer default 100
)
returns table (
  id text,
  canonical_id uuid,
  slug text,
  name text,
  category text,
  neighborhood text,
  longitude double precision,
  latitude double precision,
  official_address text,
  editorial_summary text,
  price_context text,
  time_context text,
  verification_status text,
  verified_at timestamptz,
  coordinate_source text,
  source_url text,
  secondary_source_url text,
  traits text[],
  photo_asset_path text,
  photo_alt_text text,
  photo_rights_owner text,
  photo_license_code text,
  photo_source_url text,
  photo_exact_place boolean,
  photo_focal_x_percent numeric,
  photo_focal_y_percent numeric,
  distance_m double precision
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  bounds extensions.geometry(Polygon, 4326);
  center_point extensions.geography(Point, 4326);
begin
  if p_west is null or p_east is null or p_west not between -180 and 180
    or p_east not between -180 and 180 or p_west >= p_east then
    raise exception 'west/east bounds are invalid' using errcode = '22023';
  end if;
  if p_south is null or p_north is null or p_south not between -90 and 90
    or p_north not between -90 and 90 or p_south >= p_north then
    raise exception 'south/north bounds are invalid' using errcode = '22023';
  end if;
  if (p_east - p_west) > 1 or (p_north - p_south) > 1 then
    raise exception 'viewport span may not exceed one degree' using errcode = '22023';
  end if;
  if p_result_limit is null or p_result_limit not between 1 and 200 then
    raise exception 'result_limit must be between 1 and 200' using errcode = '22023';
  end if;

  bounds := extensions.st_makeenvelope(p_west, p_south, p_east, p_north, 4326);
  center_point := extensions.st_centroid(bounds)::extensions.geography;

  return query
  select
    p.stable_key,
    p.id,
    p.slug,
    p.canonical_name,
    p.category,
    p.neighborhood,
    extensions.st_x(p.location::extensions.geometry),
    extensions.st_y(p.location::extensions.geometry),
    p.official_address,
    p.editorial_summary,
    p.price_context,
    p.time_context,
    p.verification_status,
    p.verified_at,
    sources.coordinate_source,
    sources.primary_url,
    sources.secondary_url,
    coalesce(trait_rows.traits, array[]::text[]),
    photo.asset_path,
    photo.alt_text,
    photo.rights_owner,
    photo.license_code,
    photo.source_url,
    photo.is_exact_place,
    photo.focal_x_percent,
    photo.focal_y_percent,
    extensions.st_distance(p.location, center_point)
  from public.places as p
  left join lateral (
    select array_agg(td.stable_key order by td.stable_key) as traits
    from public.place_traits as pt
    join public.trait_definitions as td on td.id = pt.trait_id
    where pt.place_id = p.id
  ) as trait_rows on true
  left join lateral (
    select pp.asset_path, pp.alt_text, pp.rights_owner, pp.license_code,
      pp.source_url, pp.is_exact_place, pp.focal_x_percent, pp.focal_y_percent
    from public.place_photos as pp
    where pp.place_id = p.id and pp.moderation_state = 'approved'
    order by pp.display_order
    limit 1
  ) as photo on true
  left join lateral (
    select
      max(ps.source_notes) filter (where ps.provider = 'audit_primary') as coordinate_source,
      max(ps.source_url) filter (where ps.provider = 'audit_primary') as primary_url,
      max(ps.source_url) filter (where ps.provider = 'openstreetmap') as secondary_url
    from private.place_source_links as psl
    join private.place_sources as ps on ps.id = psl.source_id
    where psl.place_id = p.id and psl.valid_to is null
  ) as sources on true
  where p.publication_state = 'published'
    and p.moderation_state = 'approved'
    and p.verification_status = 'verified'
    and p.operating_status <> 'permanently_closed'
    and p.location operator(extensions.&&) bounds::extensions.geography
    and extensions.st_covers(bounds, p.location::extensions.geometry)
  order by p.location operator(extensions.<->) center_point, p.stable_key
  limit p_result_limit;
end;
$$;

revoke all on function public.discoveries_near(double precision, double precision, integer, integer)
  from public;
revoke all on function public.discoveries_in_view(double precision, double precision, double precision, double precision, integer)
  from public;
grant execute on function public.discoveries_near(double precision, double precision, integer, integer)
  to anon, authenticated, service_role;
grant execute on function public.discoveries_in_view(double precision, double precision, double precision, double precision, integer)
  to anon, authenticated, service_role;
