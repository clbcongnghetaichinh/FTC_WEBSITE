-- Member accounts for the FTC website.
-- Run in the Supabase SQL editor, and always run 0002_programs_and_admin.sql right after it.
--
-- Anyone can sign up, but a new account starts as "guest" until an admin approves it on
-- /quan-tri/tai-khoan. Only approved members can open the member area. Users can never change
-- their own role.
--
-- Works on a new Supabase project and on the one the previous site used: existing profiles are
-- kept, and the previous site's other tables are not touched.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url text,
  student_id text check (student_id ~ '^K\d{9}$'),
  created_at timestamptz default now()
);

alter table public.profiles
  add column if not exists role text not null default 'guest'
  check (role in ('guest', 'member', 'admin'));

alter table public.profiles enable row level security;

-- Start from a clean set of rules. The previous site let everyone read every profile, and let
-- people create their own row, which would now let them pick their own role.
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'profiles' loop
    execute format('drop policy %I on public.profiles', p.policyname);
  end loop;
end $$;
revoke all on public.profiles from anon, authenticated;

-- Users see only their own profile. They may edit their name and student ID, but not their role.
grant select, update (display_name, avatar_url, student_id) on public.profiles to authenticated;
create policy "Users read own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Create a profile automatically for every new account, from the sign-up form's details.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_anonymous then
    return new;
  end if;
  insert into public.profiles (id, display_name, student_id)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Thành viên FTC'),
    nullif(new.raw_user_meta_data ->> 'student_id', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts made before this script (on the previous site) get a profile too, as guests.
insert into public.profiles (id, display_name)
select id, coalesce(nullif(raw_user_meta_data ->> 'full_name', ''), 'Thành viên FTC')
from auth.users
where not is_anonymous
on conflict (id) do nothing;

-- Helper for future member-only tables: true when the signed-in user is a member or admin.
create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('member', 'admin')
  );
$$;

-- Member-only posts (announcements, documents, schedules). Shown on /thanh-vien.
create table if not exists public.member_posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('announcement', 'document', 'schedule')),
  title text not null,
  body text,
  link_url text,
  published_at timestamptz not null default now()
);

alter table public.member_posts enable row level security;

drop policy if exists "Members read member posts" on public.member_posts;
create policy "Members read member posts"
  on public.member_posts for select
  using (public.is_member());
