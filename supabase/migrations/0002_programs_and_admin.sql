-- Product Lab, partners, job openings and the admin area.
-- Run after 0001_member_accounts.sql, in the Supabase SQL editor. Safe to run more than once.
--
-- Roles (profiles.role):
--   guest         signed up, waiting for approval: no member content
--   member        club member: member area, can submit ideas, can post updates for own team
--   lab_lead      member + manages ideas, products and teams
--   partner_lead  member + manages partners, job openings and partnership requests
--   admin         everything, including roles
--
-- The first admin has to be set here once, after that person has signed up (use their email):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'nguoi-quan-tri@example.com');

-- ---------------------------------------------------------------- roles

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('guest', 'member', 'lab_lead', 'partner_lead', 'admin'));

create or replace function public.has_role(allowed text[])
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any (allowed));
$$;

create or replace function public.is_member()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.has_role(array['member', 'lab_lead', 'partner_lead', 'admin']);
$$;

-- The previous site made an anonymous account, with a profile, for every visitor ("Khách …").
create or replace function public.is_visitor(account uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from auth.users where id = account and is_anonymous);
$$;

-- Admins see every real account, without those visitors.
drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles"
  on public.profiles for select to authenticated
  using (public.has_role(array['admin']) and not public.is_visitor(id));

-- The only way to change a role from the website. Admins cannot change their own role, so the
-- club can never lock itself out by accident.
create or replace function public.set_member_role(target uuid, new_role text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(array['admin']) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if target = auth.uid() then
    raise exception 'cannot change own role' using errcode = '42501';
  end if;
  update public.profiles set role = new_role where id = target;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------- settings

-- One row. Turns the two public forms on and off without a code change.
create table if not exists public.site_settings (
  id boolean primary key default true check (id),
  ideas_open boolean not null default false,
  proposals_open boolean not null default false
);
insert into public.site_settings (id) values (true) on conflict (id) do nothing;

-- ---------------------------------------------------------------- Product Lab

create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 120),
  target_users text not null check (char_length(target_users) between 5 and 500),
  problem text not null check (char_length(problem) between 10 and 2000),
  solution text not null check (char_length(solution) between 10 and 2000),
  smallest_test text not null check (char_length(smallest_test) between 5 and 1000),
  team text check (char_length(team) <= 1000),
  status text not null default 'submitted'
    check (status in ('submitted', 'reviewing', 'selected', 'declined', 'archived')),
  score_need smallint check (score_need between 0 and 35),
  score_feasible smallint check (score_feasible between 0 and 25),
  score_fintech smallint check (score_fintech between 0 and 20),
  score_commitment smallint check (score_commitment between 0 and 20),
  feedback text check (char_length(feedback) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists ideas_author_idx on public.ideas (author_id);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  tagline text not null check (char_length(tagline) <= 200),
  problem text,
  description text,
  stage text not null default 'explore'
    check (stage in ('explore', 'prototype', 'mvp', 'user_test', 'live', 'archived')),
  cycle text,
  demo_url text check (demo_url ~* '^https?://'),
  image_url text check (image_url ~* '^(https?://|/[^/])'),
  lesson text,
  idea_id uuid unique references public.ideas (id) on delete set null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.product_members (
  product_id uuid not null references public.products (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  team_role text not null default 'member' check (team_role in ('lead', 'research', 'design', 'build', 'member')),
  primary key (product_id, profile_id)
);
create index if not exists product_members_profile_idx on public.product_members (profile_id);

create table if not exists public.product_updates (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 5 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists product_updates_product_idx on public.product_updates (product_id, created_at desc);

create or replace function public.in_team(product uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.product_members where product_id = product and profile_id = auth.uid()
  ) and public.is_member();
$$;

-- Names of team members: for the team itself and for Product Lab leads. No student IDs.
create or replace function public.team_roster()
returns table (product_id uuid, profile_id uuid, display_name text, team_role text)
language sql stable security definer set search_path = public
as $$
  select m.product_id, m.profile_id, p.display_name, m.team_role
  from public.product_members m
  join public.profiles p on p.id = m.profile_id
  where public.has_role(array['lab_lead', 'admin']) or public.in_team(m.product_id)
  order by (m.team_role = 'lead') desc, p.display_name;
$$;

-- Approved members a Product Lab lead can add to a team. Names only.
create or replace function public.team_candidates()
returns table (id uuid, display_name text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.display_name from public.profiles p
  where p.role <> 'guest' and public.has_role(array['lab_lead', 'admin'])
  order by p.display_name;
$$;

-- Ideas with their author's name, for reviewers.
create or replace function public.idea_authors()
returns table (id uuid, display_name text)
language sql stable security definer set search_path = public
as $$
  select distinct p.id, p.display_name
  from public.ideas i join public.profiles p on p.id = i.author_id
  where public.has_role(array['lab_lead', 'admin']);
$$;

create or replace function public.review_idea(
  idea uuid, new_status text, need smallint, feasible smallint, fintech smallint, commitment smallint, note text
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(array['lab_lead', 'admin']) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.ideas set
    status = new_status, score_need = need, score_feasible = feasible,
    score_fintech = fintech, score_commitment = commitment, feedback = note
  where id = idea;
  if not found then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
end;
$$;

-- Turns a selected idea into a hidden product and puts its author in the team as lead.
create or replace function public.promote_idea(idea uuid)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  source public.ideas;
  new_id uuid;
begin
  if not public.has_role(array['lab_lead', 'admin']) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into source from public.ideas where id = idea and status = 'selected';
  if not found then
    raise exception 'idea is not selected' using errcode = 'P0002';
  end if;
  select id into new_id from public.products where idea_id = idea;
  if new_id is not null then
    return new_id;
  end if;
  insert into public.products (slug, name, tagline, problem, description, idea_id)
  values (
    'san-pham-' || left(replace(idea::text, '-', ''), 8),
    source.title, left(source.solution, 200), source.problem, source.solution, idea
  )
  returning id into new_id;
  insert into public.product_members (product_id, profile_id, team_role) values (new_id, source.author_id, 'lead');
  return new_id;
end;
$$;

-- ---------------------------------------------------------------- partners

-- Only public facts here: every column of a published partner can be read by anyone.
create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  description text check (char_length(description) <= 600),
  website_url text check (website_url ~* '^https?://'),
  logo_url text check (logo_url ~* '^(https?://|/[^/])'),
  sort_order int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.job_openings (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 160),
  kind text not null check (kind in ('internship', 'part_time', 'full_time')),
  location text,
  description text check (char_length(description) <= 3000),
  apply_url text not null check (apply_url ~* '^(https?://|mailto:)'),
  deadline date,
  confirmed boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  -- The club only announces positions the company has confirmed.
  constraint published_needs_confirmation check (not published or confirmed)
);
create index if not exists job_openings_partner_idx on public.job_openings (partner_id);

-- Partnership requests from the public form. Contact details: partner leads and admins only.
create table if not exists public.partner_proposals (
  id uuid primary key default gen_random_uuid(),
  company text not null check (char_length(company) between 2 and 160),
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  email text not null check (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (char_length(phone) <= 30),
  interest text not null check (interest in ('workshop', 'problem', 'recruiting', 'mentoring', 'sponsor', 'other')),
  message text not null check (char_length(message) between 10 and 3000),
  status text not null default 'new' check (status in ('new', 'contacted', 'negotiating', 'confirmed', 'closed')),
  internal_note text check (char_length(internal_note) <= 2000),
  created_at timestamptz not null default now()
);

-- The form is open to everyone, so cap it: at most 30 requests an hour in total.
create or replace function public.limit_proposals()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if (select count(*) from public.partner_proposals where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too many requests' using errcode = 'P0429';
  end if;
  return new;
end;
$$;
drop trigger if exists limit_proposals on public.partner_proposals;
create trigger limit_proposals before insert on public.partner_proposals
  for each row execute function public.limit_proposals();

-- ---------------------------------------------------------------- site content

-- Named site_* because the previous site's database already has tables called activities and
-- achievements, with different columns. Those stay as they are.
create table if not exists public.site_activities (
  id text primary key default gen_random_uuid()::text,
  category text not null,
  title text not null check (char_length(title) between 3 and 160),
  description text not null,
  image_url text not null check (image_url ~* '^(https?://|/[^/])'),
  poster text not null default 'landscape' check (poster in ('portrait', 'landscape')),
  featured boolean not null default false,
  register_url text check (register_url ~* '^https?://'),
  sort_order int not null default 0,
  published boolean not null default true
);

create table if not exists public.site_achievements (
  id text primary key default gen_random_uuid()::text,
  year int not null check (year between 2020 and 2100),
  date_label text,
  category text not null,
  title text not null check (char_length(title) between 3 and 200),
  description text not null,
  image_url text check (image_url ~* '^(https?://|/[^/])'),
  published boolean not null default true
);

alter table public.member_posts drop constraint if exists member_posts_kind_check;
alter table public.member_posts add constraint member_posts_kind_check
  check (kind in ('announcement', 'document', 'schedule', 'template'));

-- ---------------------------------------------------------------- access

-- Start from nothing, then grant exactly what the website uses. Row rules below narrow it further.
do $$
declare t text;
begin
  foreach t in array array['site_settings', 'ideas', 'products', 'product_members', 'product_updates', 'partners',
    'job_openings', 'partner_proposals', 'site_activities', 'site_achievements', 'member_posts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select on public.site_settings, public.products, public.partners, public.job_openings,
  public.site_activities, public.site_achievements to anon, authenticated;
grant select on public.ideas, public.product_members, public.product_updates, public.partner_proposals,
  public.member_posts to authenticated;
grant insert, update, delete on public.products, public.product_members, public.partners, public.job_openings,
  public.site_activities, public.site_achievements, public.member_posts to authenticated;
grant update (ideas_open, proposals_open) on public.site_settings to authenticated;
-- Authors fill in the idea itself; status, scores and feedback only change through review_idea().
grant insert (title, target_users, problem, solution, smallest_test, team) on public.ideas to authenticated;
grant insert (product_id, body), delete on public.product_updates to authenticated;
-- Senders fill in the request itself; status and notes belong to the club.
grant insert (company, contact_name, email, phone, interest, message) on public.partner_proposals to anon, authenticated;
grant update (status, internal_note), delete on public.partner_proposals to authenticated;

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and policyname like 'ftc:%' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "ftc: read settings" on public.site_settings for select using (true);
create policy "ftc: admin edits settings" on public.site_settings for update to authenticated
  using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));

create policy "ftc: read own ideas or review" on public.ideas for select to authenticated
  using (author_id = auth.uid() or public.has_role(array['lab_lead', 'admin']));
create policy "ftc: members submit ideas" on public.ideas for insert to authenticated
  with check (author_id = auth.uid() and public.is_member() and (select ideas_open from public.site_settings));

create policy "ftc: read products" on public.products for select
  using (published or public.in_team(id) or public.has_role(array['lab_lead', 'admin']));
create policy "ftc: lab manages products" on public.products for all to authenticated
  using (public.has_role(array['lab_lead', 'admin'])) with check (public.has_role(array['lab_lead', 'admin']));

create policy "ftc: read own team" on public.product_members for select to authenticated
  using (public.in_team(product_id) or public.has_role(array['lab_lead', 'admin']));
create policy "ftc: lab manages teams" on public.product_members for all to authenticated
  using (public.has_role(array['lab_lead', 'admin'])) with check (public.has_role(array['lab_lead', 'admin']));

create policy "ftc: team reads updates" on public.product_updates for select to authenticated
  using (public.in_team(product_id) or public.has_role(array['lab_lead', 'admin']));
create policy "ftc: team posts updates" on public.product_updates for insert to authenticated
  with check (created_by = auth.uid() and (public.in_team(product_id) or public.has_role(array['lab_lead', 'admin'])));
create policy "ftc: remove updates" on public.product_updates for delete to authenticated
  using (created_by = auth.uid() or public.has_role(array['lab_lead', 'admin']));

create policy "ftc: read partners" on public.partners for select
  using (published or public.has_role(array['partner_lead', 'admin']));
create policy "ftc: manage partners" on public.partners for all to authenticated
  using (public.has_role(array['partner_lead', 'admin'])) with check (public.has_role(array['partner_lead', 'admin']));

-- A job disappears after its deadline (Vietnam time) and whenever its company is hidden.
create policy "ftc: read jobs" on public.job_openings for select
  using (
    (published and confirmed
      and (deadline is null or deadline >= (now() at time zone 'Asia/Ho_Chi_Minh')::date)
      and exists (select 1 from public.partners c where c.id = partner_id and c.published))
    or public.has_role(array['partner_lead', 'admin'])
  );
create policy "ftc: manage jobs" on public.job_openings for all to authenticated
  using (public.has_role(array['partner_lead', 'admin'])) with check (public.has_role(array['partner_lead', 'admin']));

create policy "ftc: send proposal" on public.partner_proposals for insert to anon, authenticated
  with check ((select proposals_open from public.site_settings));
create policy "ftc: read proposals" on public.partner_proposals for select to authenticated
  using (public.has_role(array['partner_lead', 'admin']));
create policy "ftc: update proposals" on public.partner_proposals for update to authenticated
  using (public.has_role(array['partner_lead', 'admin'])) with check (public.has_role(array['partner_lead', 'admin']));
create policy "ftc: delete proposals" on public.partner_proposals for delete to authenticated
  using (public.has_role(array['partner_lead', 'admin']));

create policy "ftc: read activities" on public.site_activities for select using (published or public.has_role(array['admin']));
create policy "ftc: manage activities" on public.site_activities for all to authenticated
  using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));
create policy "ftc: read achievements" on public.site_achievements for select using (published or public.has_role(array['admin']));
create policy "ftc: manage achievements" on public.site_achievements for all to authenticated
  using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));
create policy "ftc: manage member posts" on public.member_posts for all to authenticated
  using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));

-- Functions are open to everyone by default; only signed-in users need the ones below.
revoke execute on function public.set_member_role(uuid, text), public.team_roster(), public.team_candidates(),
  public.idea_authors(), public.promote_idea(uuid),
  public.review_idea(uuid, text, smallint, smallint, smallint, smallint, text) from public, anon;
grant execute on function public.set_member_role(uuid, text), public.team_roster(), public.team_candidates(),
  public.idea_authors(), public.promote_idea(uuid),
  public.review_idea(uuid, text, smallint, smallint, smallint, smallint, text) to authenticated;

-- ---------------------------------------------------------------- current website content

insert into public.site_activities (id, category, title, description, image_url, poster, featured, sort_order) values
  ('fintech-foundations', 'Workshop & Talkshow', 'Chuỗi workshop nền tảng FinTech', 'Tổng quan công nghệ tài chính, Blockchain và tiền mã hóa, cùng các chuyên đề xử lý dữ liệu và SQL cho phân tích.', '/international-fintech-conference-speakers-stage.png', 'portrait', true, 1),
  ('attacker', 'Cuộc thi', 'Cuộc thi ATTACKER – Algorithmic Trading', 'Sân chơi học thuật về giao dịch thuật toán trên thị trường chứng khoán Việt Nam. Sau 3 mùa: gần 2.000 thí sinh từ khoảng 50 trường.', '/fintech-hackathon-trophy-award-ceremony.png', 'landscape', true, 2),
  ('research-group', 'Nghiên cứu khoa học', 'Nhóm nghiên cứu sinh viên', 'Reading group, coding hour và diễn đàn tài liệu để trao đổi phương pháp và chia sẻ tiến độ đề tài.', '/blockchain-banking-application-interface.png', 'landscape', true, 3),
  ('web3-career', 'Workshop & Talkshow', 'Web3 Career Innovation', 'Sự kiện về xu hướng nghề nghiệp Web3/Blockchain, thu hút hơn 3.000 sinh viên tham gia.', '/ai-finance-competition-award-ceremony.png', 'landscape', false, 4),
  ('ftccn-sharing', 'Workshop & Talkshow', 'FTCCN Sharing', 'Chuỗi chia sẻ thực tiễn về quản lý tài chính cá nhân và các công cụ công nghệ hỗ trợ.', '/partnership-certificate-fintech-vietnam.png', 'landscape', false, 5),
  ('members-meetup', 'Hoạt động nội bộ', 'Gặp mặt thành viên FTC', 'Kết nối giữa các ban và chia sẻ công việc theo nhiệm kỳ.', '/large-group-fintech-community-meeting.png', 'portrait', false, 6)
on conflict (id) do nothing;

insert into public.site_achievements (id, year, date_label, category, title, description, image_url) values
  ('attacker-2024-final', 2024, null, 'Cuộc thi học thuật', 'Chung kết cuộc thi ATTACKER 2024', 'Cuộc thi về giao dịch thuật toán trên thị trường chứng khoán Việt Nam. Sau 3 mùa, cuộc thi đã thu hút gần 2.000 thí sinh từ khoảng 50 trường.', 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/482266430_1041617031327391_4459620123367072825_n.jpg-RaWjvbXEsJhtThYouH797qRJwyhWFF.jpeg'),
  ('founded', 2020, 'Tháng 11/2020', 'Hoạt động CLB', 'Thành lập Câu lạc bộ Công nghệ – Tài chính', 'FTC được thành lập trực thuộc Khoa Tài chính – Ngân hàng, Trường Đại học Kinh tế – Luật, ĐHQG-HCM.', null)
on conflict (id) do nothing;
