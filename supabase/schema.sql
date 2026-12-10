-- Rugby club tracker: database tables.
-- Copy all of this, paste it into Supabase > SQL Editor, and click Run.
-- Safe to run more than once.

-- One row per account. "data" holds that account's whole tracker:
-- players, weekly schedules, team practices, fitness tests, goals and position standards.
create table if not exists public.tracker_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- Row Level Security: each signed-in user can only see and change their own row.
alter table public.tracker_data enable row level security;

drop policy if exists "read own tracker"   on public.tracker_data;
drop policy if exists "insert own tracker" on public.tracker_data;
drop policy if exists "update own tracker" on public.tracker_data;
drop policy if exists "delete own tracker" on public.tracker_data;

create policy "read own tracker"   on public.tracker_data for select to authenticated using (auth.uid() = user_id);
create policy "insert own tracker" on public.tracker_data for insert to authenticated with check (auth.uid() = user_id);
create policy "update own tracker" on public.tracker_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own tracker" on public.tracker_data for delete to authenticated using (auth.uid() = user_id);
