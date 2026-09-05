-- Stage 9: current private save state and atomic canonical transitions.
create table public.saved_places (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  saved_at timestamptz not null default clock_timestamp(),
  primary key (user_id, place_id)
);
create index saved_places_owner_time_idx on public.saved_places (user_id, saved_at desc, place_id);
alter table public.saved_places enable row level security;
revoke all on public.saved_places from public, anon, authenticated;
grant select on public.saved_places to authenticated;
grant all on public.saved_places to service_role;
create policy saved_places_owner_read on public.saved_places for select to authenticated
  using (user_id = (select auth.uid()));

-- Includes no-ops: retrying an old request after a later inverse operation must not reapply it.
create table private.saved_place_operations (
  user_id uuid not null references public.profiles (id) on delete cascade,
  operation_id uuid not null,
  discovery_key text not null,
  desired_saved boolean not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, operation_id)
);
revoke all on private.saved_place_operations from public, anon, authenticated;
grant all on private.saved_place_operations to service_role;
alter table private.saved_place_operations enable row level security;

-- Event-only client writes would diverge from current state; only the atomic RPC emits these.
alter policy interactions_owner_insert on public.user_place_interactions
  with check (
    (select auth.uid()) is not null and user_id = (select auth.uid())
    and event_name not in ('discovery_saved', 'discovery_unsaved')
  );

create function public.set_saved_place(
  p_discovery_id text, p_saved boolean, p_operation_id uuid
) returns table (is_saved boolean, was_duplicate boolean)
language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  place_row public.places%rowtype;
  prior_op private.saved_place_operations%rowtype;
  current_saved boolean;
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_discovery_id is null or p_discovery_id !~ '^vno-[0-9]{3}$'
    or p_saved is null or p_operation_id is null then
    raise exception 'Invalid save operation' using errcode = '22023';
  end if;
  -- Serialize per owner, including independent requests and duplicate operation IDs.
  perform 1 from public.profiles where id = owner_id for update;
  if not found then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  select * into prior_op from private.saved_place_operations
    where user_id = owner_id and operation_id = p_operation_id;
  if found and (prior_op.discovery_key <> p_discovery_id or prior_op.desired_saved <> p_saved) then
    raise exception 'Operation ID already used for a different intent' using errcode = '22023';
  end if;
  select * into place_row from public.places where stable_key = p_discovery_id for share;
  select exists(select 1 from public.saved_places where user_id = owner_id and place_id = place_row.id)
    into current_saved;
  if prior_op.operation_id is not null then
    return query select current_saved, true;
    return;
  end if;
  if p_saved and (place_row.id is null or place_row.publication_state <> 'published'
    or place_row.moderation_state <> 'approved' or place_row.verification_status <> 'verified'
    or place_row.operating_status = 'permanently_closed') then
    raise exception 'Discovery unavailable' using errcode = 'P0002';
  end if;
  if p_saved <> current_saved then
    if p_saved then
      insert into public.saved_places (user_id, place_id) values (owner_id, place_row.id);
    else
      delete from public.saved_places where user_id = owner_id and place_id = place_row.id;
    end if;
    insert into public.user_place_interactions (user_id, place_id, event_name, occurred_at, idempotency_key)
      values (owner_id, place_row.id,
        case when p_saved then 'discovery_saved' else 'discovery_unsaved' end,
        clock_timestamp(), 'saved-place:' || p_operation_id::text);
  end if;
  insert into private.saved_place_operations (user_id, operation_id, discovery_key, desired_saved)
    values (owner_id, p_operation_id, p_discovery_id, p_saved);
  return query select p_saved, false;
end;
$$;
revoke all on function public.set_saved_place(text, boolean, uuid) from public, anon;
grant execute on function public.set_saved_place(text, boolean, uuid) to authenticated;
comment on table public.saved_places is 'Private current saved state; only set_saved_place mutates and atomically emits transitions.';
