-- GoBebas Supabase Schema & Row Level Security (RLS)
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  completed_lesson_ids text[] not null default '{}',
  xp integer not null default 0 check (xp >= 0),
  saved_code jsonb not null default '{}'::jsonb,
  last_lesson_id text not null default 'go-01-halo',
  theme text not null default 'light' check (theme in ('light', 'dark')),
  daily_goal integer not null default 3 check (daily_goal in (1, 3, 5)),
  activity_log jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Safe idempotent migration for existing deployments
alter table public.user_progress
  add column if not exists daily_goal integer not null default 3 check (daily_goal in (1, 3, 5));
alter table public.user_progress
  add column if not exists activity_log jsonb not null default '{}'::jsonb;

-- Automatically refresh updated_at on every update
create or replace function public.handle_user_progress_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_progress_updated_at on public.user_progress;
create trigger trg_user_progress_updated_at
  before update on public.user_progress
  for each row
  execute function public.handle_user_progress_updated_at();

-- Enable Row Level Security (RLS)
alter table public.user_progress enable row level security;

-- Policies: each authenticated user can only access their own progress row
drop policy if exists "Users can view own progress" on public.user_progress;
create policy "Users can view own progress"
  on public.user_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own progress" on public.user_progress;
create policy "Users can insert own progress"
  on public.user_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own progress" on public.user_progress;
create policy "Users can update own progress"
  on public.user_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own progress" on public.user_progress;
create policy "Users can delete own progress"
  on public.user_progress
  for delete
  using (auth.uid() = user_id);
