
-- Roomie Phase 2 Migration: Messaging, Safety, and Privacy
-- Corrected security version
-- Preserves 0001_initial_schema.sql without modification.

-- ============================================================================
-- 1. PROFILE PRIVACY
-- ============================================================================

alter table public.profiles
  add column if not exists show_workplace boolean not null default true;

drop policy if exists "Users can view profiles of connection participants"
  on public.profiles;

create policy "Users can view profiles of connection participants"
  on public.profiles
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.connection_requests cr
      where cr.status = 'accepted'
        and (
          (cr.sender_id = auth.uid() and cr.receiver_id = profiles.id)
          or
          (cr.receiver_id = auth.uid() and cr.sender_id = profiles.id)
        )
    )
  );

-- ============================================================================
-- 2. USER BLOCKS
-- ============================================================================

create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (blocker_id, blocked_id),
  constraint chk_no_self_block check (blocker_id <> blocked_id)
);

create index if not exists idx_user_blocks_blocker
  on public.user_blocks (blocker_id);

create index if not exists idx_user_blocks_blocked
  on public.user_blocks (blocked_id);

alter table public.user_blocks enable row level security;

drop policy if exists "Users can view their own blocks"
  on public.user_blocks;

create policy "Users can view their own blocks"
  on public.user_blocks
  for select
  to authenticated
  using (auth.uid() = blocker_id);

drop policy if exists "Users can block another user"
  on public.user_blocks;

create policy "Users can block another user"
  on public.user_blocks
  for insert
  to authenticated
  with check (
    auth.uid() = blocker_id
    and blocker_id <> blocked_id
  );

drop policy if exists "Users can unblock another user"
  on public.user_blocks;

create policy "Users can unblock another user"
  on public.user_blocks
  for delete
  to authenticated
  using (auth.uid() = blocker_id);

-- Secure helper function.
-- An authenticated user can only check blocks involving themselves.

create or replace function public.has_active_block(
  user_a uuid,
  user_b uuid
)
returns boolean
language sql
security definer
stable
set search_path = pg_catalog, public
as $$
  select
    case
      when auth.uid() is null
        or user_a is null
        or user_b is null
        or (
          user_a <> auth.uid()
          and user_b <> auth.uid()
        )
      then false
      else exists (
        select 1
        from public.user_blocks b
        where
          (b.blocker_id = user_a and b.blocked_id = user_b)
          or
          (b.blocker_id = user_b and b.blocked_id = user_a)
      )
    end;
$$;

revoke all on function public.has_active_block(uuid, uuid)
  from public, anon, authenticated;

grant execute on function public.has_active_block(uuid, uuid)
  to authenticated;

-- ============================================================================
-- 3. USER REPORTS
-- ============================================================================

create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  property_id uuid references public.properties(id) on delete set null,
  reason text not null check (
    reason in (
      'spam_or_broker',
      'misleading_listing',
      'harassment',
      'unsafe_or_underage',
      'other'
    )
  ),
  details text not null check (
    char_length(trim(details)) >= 10
    and char_length(details) <= 600
  ),
  status text not null default 'open'
    check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default timezone('utc', now()),
  constraint chk_report_target
    check (reported_user_id is not null or property_id is not null),
  constraint chk_report_not_self
    check (
      reported_user_id is null
      or reported_user_id <> reporter_id
    )
);

-- Ensure the self-report constraint also exists if the table was
-- created by an earlier version of this migration.

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.user_reports'::regclass
      and conname = 'chk_report_not_self'
  ) then
    alter table public.user_reports
      add constraint chk_report_not_self
      check (
        reported_user_id is null
        or reported_user_id <> reporter_id
      );
  end if;
end $$;

create index if not exists idx_user_reports_reporter
  on public.user_reports (reporter_id);

alter table public.user_reports enable row level security;

drop policy if exists "Users can view own submitted reports"
  on public.user_reports;

create policy "Users can view own submitted reports"
  on public.user_reports
  for select
  to authenticated
  using (auth.uid() = reporter_id);

drop policy if exists "Users can submit reports as themselves"
  on public.user_reports;

create policy "Users can submit reports as themselves"
  on public.user_reports
  for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and status = 'open'
    and (
      reported_user_id is null
      or reported_user_id <> auth.uid()
    )
  );

-- ============================================================================
-- 4. CONNECTION REQUEST UPDATE SECURITY
-- ============================================================================

-- Remove existing UPDATE and ALL policies on this table.
-- Preserve SELECT, INSERT, and DELETE policies from migration 0001.

do $$
declare
  p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'connection_requests'
      and cmd in ('UPDATE', 'ALL')
  loop
    execute format(
      'drop policy %I on public.connection_requests',
      p.policyname
    );
  end loop;
end $$;

-- Users may update only the status column.
revoke update on table public.connection_requests
  from public, anon, authenticated;

grant update (status) on table public.connection_requests
  to authenticated;

create policy "Receivers can respond to pending connection requests"
  on public.connection_requests
  for update
  to authenticated
  using (
    auth.uid() = receiver_id
    and status = 'pending'
  )
  with check (
    auth.uid() = receiver_id
    and status in ('accepted', 'rejected')
  );

-- ============================================================================
-- 5. MESSAGES
-- ============================================================================

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null
    references public.connection_requests(id) on delete cascade,
  sender_id uuid not null
    references public.profiles(id) on delete cascade,
  body text not null check (
    char_length(trim(body)) >= 1
    and char_length(body) <= 1000
  ),
  created_at timestamptz not null default timezone('utc', now()),
  read_at timestamptz
);

create index if not exists idx_messages_connection_created
  on public.messages (connection_id, created_at asc);

alter table public.messages enable row level security;

-- Restrict inserts to the fields users actually need to supply.
revoke insert on table public.messages
  from public, anon, authenticated;

grant insert (connection_id, sender_id, body)
  on table public.messages
  to authenticated;

-- Restrict updates to read_at only.
revoke update on table public.messages
  from public, anon, authenticated;

grant update (read_at)
  on table public.messages
  to authenticated;

drop policy if exists "Participants can read accepted connection messages"
  on public.messages;

create policy "Participants can read accepted connection messages"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.connection_requests cr
      where cr.id = messages.connection_id
        and cr.status = 'accepted'
        and (
          cr.sender_id = auth.uid()
          or cr.receiver_id = auth.uid()
        )
        and not public.has_active_block(
          cr.sender_id,
          cr.receiver_id
        )
    )
  );

drop policy if exists "Participants can send messages in accepted connections"
  on public.messages;

create policy "Participants can send messages in accepted connections"
  on public.messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and read_at is null
    and exists (
      select 1
      from public.connection_requests cr
      where cr.id = messages.connection_id
        and cr.status = 'accepted'
        and (
          cr.sender_id = auth.uid()
          or cr.receiver_id = auth.uid()
        )
        and not public.has_active_block(
          cr.sender_id,
          cr.receiver_id
        )
    )
  );

drop policy if exists "Recipients can mark messages read"
  on public.messages;

create policy "Recipients can mark messages read"
  on public.messages
  for update
  to authenticated
  using (
    sender_id <> auth.uid()
    and exists (
      select 1
      from public.connection_requests cr
      where cr.id = messages.connection_id
        and cr.status = 'accepted'
        and (
          cr.sender_id = auth.uid()
          or cr.receiver_id = auth.uid()
        )
        and not public.has_active_block(
          cr.sender_id,
          cr.receiver_id
        )
    )
  )
  with check (
    sender_id <> auth.uid()
    and read_at is not null
    and exists (
      select 1
      from public.connection_requests cr
      where cr.id = messages.connection_id
        and cr.status = 'accepted'
        and (
          cr.sender_id = auth.uid()
          or cr.receiver_id = auth.uid()
        )
        and not public.has_active_block(
          cr.sender_id,
          cr.receiver_id
        )
    )
  );

-- ============================================================================
-- 6. SUPABASE REALTIME
-- ============================================================================

do $$
begin
  if exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    alter publication supabase_realtime
      add table public.messages;
  end if;
exception
  when duplicate_object then
    null;
end $$;


-- ============================================================================
-- 7. EXPLICIT TABLE PRIVILEGES
-- ============================================================================

-- User blocks: read own blocks, create blocks, and remove own blocks.
revoke all on table public.user_blocks
  from public, anon, authenticated;

grant select, delete on table public.user_blocks
  to authenticated;

grant insert (blocker_id, blocked_id)
  on table public.user_blocks
  to authenticated;

-- User reports: submit reports and read submitted reports only.
revoke all on table public.user_reports
  from public, anon, authenticated;

grant select on table public.user_reports
  to authenticated;

grant insert (
  reporter_id,
  reported_user_id,
  property_id,
  reason,
  details
)
on table public.user_reports
to authenticated;

-- Messages: read, send, and mark received messages as read.
revoke all on table public.messages
  from public, anon, authenticated;

grant select on table public.messages
  to authenticated;

grant insert (connection_id, sender_id, body)
  on table public.messages
  to authenticated;

grant update (read_at)
  on table public.messages
  to authenticated;
-- End of Roomie Phase 2 migration.
