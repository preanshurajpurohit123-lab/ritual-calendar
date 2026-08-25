-- Ritual: daily routine tracker
-- Run this once in your Supabase project's SQL Editor:
--   Dashboard → SQL Editor → New query → paste → Run
--
-- Safe to re-run: every statement uses IF NOT EXISTS or ON CONFLICT DO NOTHING.

-- ------------------------------------------------------------------ --
-- PART 1: Tables
-- ------------------------------------------------------------------ --

-- 1. Habits
create table if not exists habits (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  name       text        not null,
  created_at timestamptz not null default now()
);

-- 2. Habit completions
create table if not exists habit_completions (
  id         uuid    primary key default gen_random_uuid(),
  user_id    uuid    not null references auth.users(id) on delete cascade,
  habit_id   uuid    not null references habits(id) on delete cascade,
  date       date    not null,
  completed  boolean not null default true,
  unique (habit_id, date)
);

-- 3. Reminders
create table if not exists reminders (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  date       date        not null,
  time       time        not null,
  text       text        not null,
  created_at timestamptz not null default now()
);

-- 4. Activity logs
create table if not exists activity_logs (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  date       date        not null,
  note       text        not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

-- 5. Activity photos
create table if not exists activity_photos (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  date       date        not null,
  url        text        not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ --
-- PART 2: Row Level Security (tables)
-- ------------------------------------------------------------------ --

alter table habits            enable row level security;
alter table habit_completions enable row level security;
alter table reminders         enable row level security;
alter table activity_logs     enable row level security;
alter table activity_photos   enable row level security;

drop policy if exists "own habits"            on habits;
drop policy if exists "own habit_completions" on habit_completions;
drop policy if exists "own reminders"         on reminders;
drop policy if exists "own activity_logs"     on activity_logs;
drop policy if exists "own activity_photos"   on activity_photos;

create policy "own habits" on habits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own habit_completions" on habit_completions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own reminders" on reminders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own activity_logs" on activity_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own activity_photos" on activity_photos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ------------------------------------------------------------------ --
-- PART 3: Storage buckets + policies
--
-- If this block errors with "must be owner of table objects", run PART 3
-- separately via: Dashboard → Storage → New bucket (name: photos, public)
--                                     → New bucket (name: avatars, public)
-- Then add policies via: Storage → photos → Policies → New Policy
--   Template: "Give users access to own folder"  (auth.uid()::text = folder)
-- ------------------------------------------------------------------ --

insert into storage.buckets (id, name, public)
  values ('photos',  'photos',  true)
  on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true)
  on conflict (id) do update set public = true;

drop policy if exists "users manage their own photo files"  on storage.objects;
drop policy if exists "users manage their own avatar files" on storage.objects;

create policy "users manage their own photo files"
  on storage.objects for all
  using  (bucket_id = 'photos'  and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'photos'  and auth.uid()::text = (storage.foldername(name))[1]);

create policy "users manage their own avatar files"
  on storage.objects for all
  using  (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
