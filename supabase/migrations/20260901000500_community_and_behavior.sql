-- Community proposals remain separate from canonical records. Stage 5 adds no community UI.

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id),
  place_id uuid not null references public.places (id),
  overall_value numeric(4, 3) not null check (overall_value between 0 and 1),
  body text not null check (char_length(btrim(body)) between 20 and 4000),
  visit_context text,
  visited_on date,
  moderation_state text not null default 'pending'
    check (moderation_state in ('pending', 'published', 'rejected', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (author_id, place_id)
);

create table public.review_traits (
  review_id uuid not null references public.reviews (id) on delete cascade,
  dimension_key text not null
    check (dimension_key ~ '^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$'),
  value numeric(4, 3) not null check (value between -1 and 1),
  applicability_context text,
  created_at timestamptz not null default now(),
  primary key (review_id, dimension_key)
);

create table public.user_place_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  place_id uuid not null references public.places (id),
  event_name text not null check (event_name in (
    'discovery_impression', 'discovery_opened', 'discovery_saved',
    'discovery_unsaved', 'discovery_liked', 'discovery_disliked',
    'discovery_dismissed', 'discovery_visited', 'review_submitted',
    'discovery_shared', 'route_started', 'route_completed'
  )),
  occurred_at timestamptz not null default now(),
  session_id uuid,
  lens_key text,
  coarse_context jsonb not null default '{}'::jsonb,
  rank_position integer check (rank_position is null or rank_position >= 0),
  ranking_version text,
  metadata_version smallint not null default 1 check (metadata_version > 0),
  privacy_safe_metadata jsonb not null default '{}'::jsonb,
  idempotency_key text,
  check (jsonb_typeof(coarse_context) = 'object'),
  check (jsonb_typeof(privacy_safe_metadata) = 'object'),
  unique nulls not distinct (user_id, idempotency_key)
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id),
  submission_type text not null
    check (submission_type in ('new_place', 'place_correction', 'photo', 'closure')),
  target_place_id uuid references public.places (id),
  proposed_fields jsonb not null default '{}'::jsonb,
  proposed_location extensions.geography(Point, 4326),
  evidence jsonb not null default '[]'::jsonb,
  workflow_state text not null default 'pending'
    check (workflow_state in ('draft', 'pending', 'under_review', 'approved', 'rejected', 'withdrawn')),
  assigned_moderator_id uuid references auth.users (id),
  resolution_note text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(proposed_fields) = 'object'),
  check (jsonb_typeof(evidence) = 'array'),
  check (submission_type <> 'place_correction' or target_place_id is not null),
  check ((workflow_state in ('approved', 'rejected')) = (resolved_at is not null))
);

create table public.submission_votes (
  submission_id uuid not null references public.submissions (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  vote_type text not null check (vote_type in ('support', 'challenge')),
  reason text check (reason is null or char_length(reason) <= 1000),
  created_at timestamptz not null default now(),
  primary key (submission_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id),
  target_type text not null check (target_type in ('place', 'review', 'submission', 'profile', 'photo')),
  target_id uuid not null,
  reason text not null check (reason in ('incorrect', 'unsafe', 'rights', 'spam', 'harassment', 'other')),
  details text check (details is null or char_length(details) <= 2000),
  state text not null default 'open' check (state in ('open', 'under_review', 'resolved', 'dismissed')),
  assigned_moderator_id uuid references auth.users (id),
  resolution_note text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((state in ('resolved', 'dismissed')) = (resolved_at is not null))
);

revoke all on table public.reviews, public.review_traits,
  public.user_place_interactions, public.submissions,
  public.submission_votes, public.reports from anon, authenticated;

grant select on table public.reviews, public.review_traits to anon, authenticated;
grant insert on table public.reviews, public.review_traits to authenticated;
grant update (overall_value, body, visit_context, visited_on, updated_at)
  on table public.reviews to authenticated;
grant update (value, applicability_context)
  on table public.review_traits to authenticated;
grant delete on table public.review_traits to authenticated;

grant select, insert on table public.user_place_interactions to authenticated;

grant select, insert on table public.submissions to authenticated;
grant update (proposed_fields, proposed_location, evidence, updated_at)
  on table public.submissions to authenticated;

grant select, insert, delete on table public.submission_votes to authenticated;
grant select, insert on table public.reports to authenticated;

grant all on table public.reviews, public.review_traits,
  public.user_place_interactions, public.submissions,
  public.submission_votes, public.reports to service_role;

alter table public.reviews enable row level security;
alter table public.review_traits enable row level security;
alter table public.user_place_interactions enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_votes enable row level security;
alter table public.reports enable row level security;

create policy reviews_published_read
  on public.reviews for select to anon, authenticated
  using (moderation_state = 'published');
create policy reviews_owner_read
  on public.reviews for select to authenticated
  using ((select auth.uid()) is not null and author_id = (select auth.uid()));
create policy reviews_owner_insert
  on public.reviews for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and author_id = (select auth.uid())
    and moderation_state = 'pending'
  );
create policy reviews_owner_update_pending
  on public.reviews for update to authenticated
  using (author_id = (select auth.uid()) and moderation_state = 'pending')
  with check (author_id = (select auth.uid()) and moderation_state = 'pending');

create policy review_traits_visible_review_read
  on public.review_traits for select to anon, authenticated
  using (exists (
    select 1 from public.reviews
    where public.reviews.id = review_traits.review_id
  ));
create policy review_traits_owner_insert
  on public.review_traits for insert to authenticated
  with check (exists (
    select 1 from public.reviews
    where public.reviews.id = review_traits.review_id
      and public.reviews.author_id = (select auth.uid())
      and public.reviews.moderation_state = 'pending'
  ));
create policy review_traits_owner_update
  on public.review_traits for update to authenticated
  using (exists (
    select 1 from public.reviews
    where public.reviews.id = review_traits.review_id
      and public.reviews.author_id = (select auth.uid())
      and public.reviews.moderation_state = 'pending'
  ))
  with check (exists (
    select 1 from public.reviews
    where public.reviews.id = review_traits.review_id
      and public.reviews.author_id = (select auth.uid())
      and public.reviews.moderation_state = 'pending'
  ));
create policy review_traits_owner_delete
  on public.review_traits for delete to authenticated
  using (exists (
    select 1 from public.reviews
    where public.reviews.id = review_traits.review_id
      and public.reviews.author_id = (select auth.uid())
      and public.reviews.moderation_state = 'pending'
  ));

create policy interactions_owner_read
  on public.user_place_interactions for select to authenticated
  using ((select auth.uid()) is not null and user_id = (select auth.uid()));
create policy interactions_owner_insert
  on public.user_place_interactions for insert to authenticated
  with check ((select auth.uid()) is not null and user_id = (select auth.uid()));

create policy submissions_owner_read
  on public.submissions for select to authenticated
  using ((select auth.uid()) is not null and author_id = (select auth.uid()));
create policy submissions_owner_insert
  on public.submissions for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and author_id = (select auth.uid())
    and workflow_state in ('draft', 'pending')
    and assigned_moderator_id is null
    and resolution_note is null
    and resolved_at is null
  );
create policy submissions_owner_update_pending
  on public.submissions for update to authenticated
  using (author_id = (select auth.uid()) and workflow_state in ('draft', 'pending'))
  with check (author_id = (select auth.uid()) and workflow_state in ('draft', 'pending'));

create policy submission_votes_visible_submission_read
  on public.submission_votes for select to authenticated
  using (exists (
    select 1 from public.submissions
    where public.submissions.id = submission_votes.submission_id
  ));
create policy submission_votes_owner_insert
  on public.submission_votes for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and user_id = (select auth.uid())
    and exists (
      select 1 from public.submissions
      where public.submissions.id = submission_votes.submission_id
        and public.submissions.workflow_state in ('pending', 'under_review')
    )
  );
create policy submission_votes_owner_delete
  on public.submission_votes for delete to authenticated
  using (user_id = (select auth.uid()));

create policy reports_owner_read
  on public.reports for select to authenticated
  using ((select auth.uid()) is not null and reporter_id = (select auth.uid()));
create policy reports_owner_insert
  on public.reports for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and reporter_id = (select auth.uid())
    and state = 'open'
    and assigned_moderator_id is null
    and resolution_note is null
    and resolved_at is null
  );
