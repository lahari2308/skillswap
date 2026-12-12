-- =====================================================================
-- SkillSwap database schema for Supabase (PostgreSQL)
-- HOW TO RUN: Supabase dashboard -> SQL Editor -> New query -> paste ALL of this -> Run.
-- Run it once on a fresh project. Safe to read top to bottom: tables, security (RLS), storage, seed data.
-- =====================================================================

-- ---------- 1. TABLES ----------

-- One row per student. id = the login user's id from Supabase Auth.
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 80),
  college     text not null,
  dept        text not null,
  year        text not null,
  bio         text not null default '' check (char_length(bio) <= 300),
  photo_url   text,
  mode        text not null default 'Online' check (mode in ('Online','Offline','Both')),
  days        text[] not null default '{}',
  slots       text[] not null default '{}',
  duration    text not null default '1 hour',
  learn_level text not null default 'Beginner',
  teach       jsonb  not null default '[]',   -- [{ "skill": "Java", "level": "Advanced" }]
  learn       text[] not null default '{}',   -- ["UI/UX", "Figma"]
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Catalogue of skills (for future dropdowns / admin editing).
create table public.skills (
  id       serial primary key,
  name     text not null unique,
  category text not null
);

-- A request from one student to swap skills with another.
create table public.exchange_requests (
  id              uuid primary key default gen_random_uuid(),
  from_user       uuid not null references public.profiles(id) on delete cascade,
  to_user         uuid not null references public.profiles(id) on delete cascade,
  offered_skill   text not null,
  requested_skill text not null,
  status          text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at      timestamptz not null default now(),
  check (from_user <> to_user)
);
-- Only one open (pending/accepted) request per pair, in one direction.
create unique index one_open_request on public.exchange_requests (from_user, to_user)
  where status in ('pending','accepted');

create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  sender_id   uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 2000),
  read        boolean not null default false,
  created_at  timestamptz not null default now(),
  check (sender_id <> receiver_id)
);
create index messages_receiver_idx on public.messages (receiver_id, created_at);
create index messages_sender_idx   on public.messages (sender_id, created_at);

create table public.sessions (
  id           uuid primary key default gen_random_uuid(),
  creator_id   uuid not null references public.profiles(id) on delete cascade,
  partner_id   uuid not null references public.profiles(id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 120),
  session_date date not null,
  session_time time not null,
  status       text not null default 'upcoming' check (status in ('upcoming','completed','cancelled')),
  created_at   timestamptz not null default now(),
  check (creator_id <> partner_id)
);

create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles(id) on delete cascade,
  type       text not null default 'text' check (type in ('text','project')),
  category   text not null,
  body       text not null check (char_length(body) between 5 and 2000),
  created_at timestamptz not null default now()
);

create table public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

create table public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table public.groups (
  id       uuid primary key default gen_random_uuid(),
  name     text not null unique,
  category text not null
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  primary key (group_id, user_id)
);

-- Star ratings given after a completed session. One rating per person per session.
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  stars       int  not null check (stars between 1 and 5),
  review      text not null default '' check (char_length(review) <= 200),
  created_at  timestamptz not null default now(),
  unique (session_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);

create table public.skill_progress (
  user_id  uuid not null references public.profiles(id) on delete cascade,
  skill    text not null,
  progress int  not null default 0 check (progress between 0 and 100),
  primary key (user_id, skill)
);

-- Keep profiles.updated_at fresh.
create function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- 2. SECURITY (Row Level Security) ----------
-- RLS = the database itself decides who can read/write each row, so even though the
-- public "anon key" is in the website code, nobody can touch data they shouldn't.

alter table public.profiles          enable row level security;
alter table public.skills            enable row level security;
alter table public.exchange_requests enable row level security;
alter table public.messages          enable row level security;
alter table public.sessions          enable row level security;
alter table public.posts             enable row level security;
alter table public.post_likes        enable row level security;
alter table public.post_comments     enable row level security;
alter table public.groups            enable row level security;
alter table public.group_members     enable row level security;
alter table public.reviews           enable row level security;
alter table public.skill_progress    enable row level security;

-- profiles: any logged-in student can read; you can only create/change your own.
create policy "profiles read"   on public.profiles for select to authenticated using (true);
create policy "profiles insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "skills read" on public.skills for select to authenticated using (true);

-- requests: only the two people involved can see them; only the receiver can accept/reject.
create policy "requests read"   on public.exchange_requests for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());
create policy "requests insert" on public.exchange_requests for insert to authenticated
  with check (from_user = auth.uid());
create policy "requests update" on public.exchange_requests for update to authenticated
  using (to_user = auth.uid()) with check (to_user = auth.uid());
revoke update on public.exchange_requests from authenticated;
grant  update (status) on public.exchange_requests to authenticated;   -- only status can change

-- messages: only sender/receiver can read; you can only message someone you have an ACCEPTED exchange with.
create policy "messages read" on public.messages for select to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());
create policy "messages insert" on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid() and exists (
      select 1 from public.exchange_requests r
      where r.status = 'accepted'
        and ((r.from_user = auth.uid() and r.to_user = receiver_id)
          or (r.to_user = auth.uid() and r.from_user = receiver_id))));
create policy "messages mark read" on public.messages for update to authenticated
  using (receiver_id = auth.uid()) with check (receiver_id = auth.uid());
revoke update on public.messages from authenticated;
grant  update (read) on public.messages to authenticated;

-- sessions: both people can see and change them.
create policy "sessions read"   on public.sessions for select to authenticated
  using (creator_id = auth.uid() or partner_id = auth.uid());
create policy "sessions insert" on public.sessions for insert to authenticated
  with check (creator_id = auth.uid());
create policy "sessions update" on public.sessions for update to authenticated
  using (creator_id = auth.uid() or partner_id = auth.uid())
  with check (creator_id = auth.uid() or partner_id = auth.uid());
revoke update on public.sessions from authenticated;
grant  update (title, session_date, session_time, status) on public.sessions to authenticated;

-- community
create policy "posts read"   on public.posts for select to authenticated using (true);
create policy "posts insert" on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy "posts delete" on public.posts for delete to authenticated using (author_id = auth.uid());
create policy "likes read"   on public.post_likes for select to authenticated using (true);
create policy "likes insert" on public.post_likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes delete" on public.post_likes for delete to authenticated using (user_id = auth.uid());
create policy "comments read"   on public.post_comments for select to authenticated using (true);
create policy "comments insert" on public.post_comments for insert to authenticated with check (author_id = auth.uid());
create policy "groups read"      on public.groups for select to authenticated using (true);
create policy "members read"     on public.group_members for select to authenticated using (true);
create policy "members join"     on public.group_members for insert to authenticated with check (user_id = auth.uid());
create policy "members leave"    on public.group_members for delete to authenticated using (user_id = auth.uid());

-- reviews: anyone logged in can read; you can rate only the other person of a COMPLETED session you took part in.
create policy "reviews read" on public.reviews for select to authenticated using (true);
create policy "reviews insert" on public.reviews for insert to authenticated
  with check (
    reviewer_id = auth.uid() and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.status = 'completed'
        and ((s.creator_id = auth.uid() and s.partner_id = reviewee_id)
          or (s.partner_id = auth.uid() and s.creator_id = reviewee_id))));

-- learning progress: private to you
create policy "progress read"   on public.skill_progress for select to authenticated using (user_id = auth.uid());
create policy "progress insert" on public.skill_progress for insert to authenticated with check (user_id = auth.uid());
create policy "progress update" on public.skill_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- 3. STORAGE (profile photos) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

create policy "avatars public read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars upload own"  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars update own"  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars delete own"  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- 4. REALTIME (live chat) ----------
alter publication supabase_realtime add table public.messages;

-- ---------- 5. SEED DATA ----------
insert into public.skills (name, category) values
 ('Java','Programming'),('Python','Programming'),('JavaScript','Programming'),('React','Programming'),
 ('C++','Programming'),('SQL','Programming'),('Data Structures','Programming'),
 ('UI/UX','Design'),('Figma','Design'),('Graphic Design','Design'),('Video Editing','Design'),
 ('Public Speaking','Communication'),('Content Writing','Communication'),('Interview Prep','Communication'),
 ('Portrait Photography','Photography'),('Photo Editing','Photography'),('Videography','Photography'),
 ('Calculus','Academics'),('Physics','Academics'),('Statistics','Academics'),('Research Writing','Academics'),
 ('Marketing','Business'),('Finance Basics','Business'),('Startup Pitching','Business')
on conflict (name) do nothing;

insert into public.groups (name, category) values
 ('Web Dev Circle','Programming'),('Design Critique Club','Design'),
 ('Pitch Practice','Business'),('Exam Prep Buddies','Academics')
on conflict (name) do nothing;
