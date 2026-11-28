-- JapaTapa Optional Cloud Sync Schema (Supabase / PostgreSQL)
-- Run this in your Supabase SQL Editor when enabling optional account sync.

create table if not exists public.japa_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  mantra_id text not null check (mantra_id in ('krishna-klesha-nashaya', 'gayatri-mantra')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  local_date date not null,
  target_count integer not null check (target_count >= 3 and target_count % 3 = 0),
  completed_count integer not null check (completed_count >= 0),
  extended_count integer not null default 0 check (extended_count >= 0),
  duration_seconds integer not null check (duration_seconds >= 0),
  pace text not null check (pace in ('vilambita', 'madhya', 'druta')),
  mode text not null check (mode in ('manual', 'pravaha')),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists japa_sessions_user_updated_idx
  on public.japa_sessions (user_id, updated_at desc);

create index if not exists japa_sessions_user_local_date_idx
  on public.japa_sessions (user_id, local_date desc);

alter table public.japa_sessions enable row level security;

create policy "Users can view their own japa sessions"
  on public.japa_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own japa sessions"
  on public.japa_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own japa sessions"
  on public.japa_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own japa sessions"
  on public.japa_sessions for delete
  using (auth.uid() = user_id);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 1,
  preferences jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy "Users can view their own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert their own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own preferences"
  on public.user_preferences for delete
  using (auth.uid() = user_id);
