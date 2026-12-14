-- LearnSphere database schema for Supabase.
-- Run once: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  role text not null default 'student' check (role in ('student', 'tutor')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  description text default '',
  instructor text default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  youtube_id text,
  start_sec integer,
  video_url text,
  duration_sec integer,
  position integer not null default 0
);
create index if not exists lessons_course_idx on public.lessons (course_id, position);

create table if not exists public.progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  completed boolean not null default false,
  rating smallint check (rating between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  subject text not null,
  video_url text not null,
  size bigint not null default 0,
  course_id uuid references public.courses (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Profile row for every new sign-up ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data ->> 'role' = 'tutor' then 'tutor' else 'student' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.courses  enable row level security;
alter table public.lessons  enable row level security;
alter table public.progress enable row level security;
alter table public.uploads  enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles for select using (auth.uid() = id);

drop policy if exists "courses: anyone can read" on public.courses;
create policy "courses: anyone can read" on public.courses for select using (true);
drop policy if exists "courses: create own" on public.courses;
create policy "courses: create own" on public.courses for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "courses: edit own" on public.courses;
create policy "courses: edit own" on public.courses for update to authenticated using (created_by = auth.uid());
drop policy if exists "courses: delete own" on public.courses;
create policy "courses: delete own" on public.courses for delete to authenticated using (created_by = auth.uid());

drop policy if exists "lessons: anyone can read" on public.lessons;
create policy "lessons: anyone can read" on public.lessons for select using (true);
drop policy if exists "lessons: add to own course" on public.lessons;
create policy "lessons: add to own course" on public.lessons for insert to authenticated
  with check (exists (select 1 from public.courses c where c.id = course_id and c.created_by = auth.uid()));

drop policy if exists "progress: own rows" on public.progress;
create policy "progress: own rows" on public.progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "uploads: own rows" on public.uploads;
create policy "uploads: own rows" on public.uploads for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Storage bucket for uploaded videos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/*'])
on conflict (id) do nothing;

drop policy if exists "videos: upload into own folder" on storage.objects;
create policy "videos: upload into own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "videos: public read" on storage.objects;
create policy "videos: public read" on storage.objects for select using (bucket_id = 'videos');

-- ---------- Starter courses (same as src/lib/seed.ts) ----------
insert into public.courses (id, title, subject, description, instructor, created_at) values
  ('11111111-1111-4111-8111-000000000001', 'Complete Web Development', 'Web Development', 'HTML, CSS and JavaScript, from your first tag to interactive pages.', 'freeCodeCamp.org', '2026-12-01'),
  ('11111111-1111-4111-8111-000000000002', 'Python Programming', 'Programming', 'Start programming with Python: variables, functions, classes and small projects.', 'freeCodeCamp.org', '2026-12-01'),
  ('11111111-1111-4111-8111-000000000003', 'Database Management System', 'Database', 'DBMS concepts, SQL queries, keys and database design with ER diagrams.', 'freeCodeCamp.org', '2026-12-01'),
  ('11111111-1111-4111-8111-000000000004', 'Java Programming', 'Programming', 'Java basics and object-oriented programming, with live coding sessions.', 'freeCodeCamp.org', '2026-12-01'),
  ('11111111-1111-4111-8111-000000000005', 'Data Structures and Algorithms', 'Computer Science', 'What algorithms and data structures are, how to measure them, and how to use them.', 'freeCodeCamp.org', '2026-12-01')
on conflict (id) do nothing;

insert into public.lessons (id, course_id, title, youtube_id, start_sec, duration_sec, position) values
  ('22222222-2222-4222-8222-000000000101', '11111111-1111-4111-8111-000000000001', 'HTML from scratch', 'mU6anWqZJcc', 0, 11763, 0),
  ('22222222-2222-4222-8222-000000000102', '11111111-1111-4111-8111-000000000001', 'Introduction to CSS', 'mU6anWqZJcc', 11763, 1694, 1),
  ('22222222-2222-4222-8222-000000000103', '11111111-1111-4111-8111-000000000001', 'CSS syntax and beyond', 'mU6anWqZJcc', 13457, 27995, 2),
  ('22222222-2222-4222-8222-000000000104', '11111111-1111-4111-8111-000000000001', 'JavaScript full course', 'PkZNo7MFNFg', 0, null, 3),
  ('22222222-2222-4222-8222-000000000201', '11111111-1111-4111-8111-000000000002', 'Learn Python: full course', 'rfscVS0vtbw', 0, 16012, 0),
  ('22222222-2222-4222-8222-000000000301', '11111111-1111-4111-8111-000000000003', 'SQL and databases', 'HXV3zeQKqGY', 0, 14153, 0),
  ('22222222-2222-4222-8222-000000000302', '11111111-1111-4111-8111-000000000003', 'Designing an ER diagram', 'HXV3zeQKqGY', 14153, 761, 1),
  ('22222222-2222-4222-8222-000000000303', '11111111-1111-4111-8111-000000000003', 'Converting ER diagrams to schemas', 'HXV3zeQKqGY', 14914, 725, 2),
  ('22222222-2222-4222-8222-000000000401', '11111111-1111-4111-8111-000000000004', 'Basic Java keywords explained', 'grEKMHGYyns', 0, 1319, 0),
  ('22222222-2222-4222-8222-000000000402', '11111111-1111-4111-8111-000000000004', 'Keywords: coding session', 'grEKMHGYyns', 1319, 33033, 1),
  ('22222222-2222-4222-8222-000000000501', '11111111-1111-4111-8111-000000000005', 'Introduction to algorithms', '8hly31xKli0', 0, 7064, 0),
  ('22222222-2222-4222-8222-000000000502', '11111111-1111-4111-8111-000000000005', 'Introduction to data structures', '8hly31xKli0', 7064, 12264, 1)
on conflict (id) do nothing;
