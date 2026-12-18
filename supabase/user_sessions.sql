-- Run this SQL once in Supabase Dashboard -> SQL Editor
-- Enables per-device session tracking (Laptop / Mobile) and remote sign-out from another device.

create table if not exists public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null,
  device_name text not null,
  device_type text not null check (device_type in ('desktop', 'mobile', 'tablet')),
  browser text not null,
  os text not null,
  last_active_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, device_id)
);

alter table public.user_sessions enable row level security;

drop policy if exists "Users can view own device sessions" on public.user_sessions;
create policy "Users can view own device sessions"
  on public.user_sessions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own device sessions" on public.user_sessions;
create policy "Users can insert own device sessions"
  on public.user_sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own device sessions" on public.user_sessions;
create policy "Users can update own device sessions"
  on public.user_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own device sessions" on public.user_sessions;
create policy "Users can delete own device sessions"
  on public.user_sessions for delete
  using (auth.uid() = user_id);

create index if not exists idx_user_sessions_user_active
  on public.user_sessions (user_id, last_active_at desc);
