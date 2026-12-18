-- Run this SQL once in Supabase Dashboard -> SQL Editor
-- Enables server-sent Web Push notifications for installed PWAs (Android & iOS 16.4+)

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  device_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users can view own push subscriptions" on public.push_subscriptions;
create policy "Users can view own push subscriptions"
  on public.push_subscriptions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own push subscriptions" on public.push_subscriptions;
create policy "Users can insert own push subscriptions"
  on public.push_subscriptions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own push subscriptions" on public.push_subscriptions;
create policy "Users can update own push subscriptions"
  on public.push_subscriptions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own push subscriptions" on public.push_subscriptions;
create policy "Users can delete own push subscriptions"
  on public.push_subscriptions for delete
  using (auth.uid() = user_id);

create table if not exists public.push_sent_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reminder_key text not null,
  sent_at timestamptz not null default now(),
  unique (user_id, reminder_key)
);

alter table public.push_sent_log enable row level security;

-- Only service_role (server cron) reads/writes push_sent_log; users can view their own if needed.
drop policy if exists "Users can view own push sent log" on public.push_sent_log;
create policy "Users can view own push sent log"
  on public.push_sent_log for select
  using (auth.uid() = user_id);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions (user_id);

create index if not exists idx_push_sent_log_user_key
  on public.push_sent_log (user_id, reminder_key);
