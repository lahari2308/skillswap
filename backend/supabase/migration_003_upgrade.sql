-- =====================================================================
-- SkillSwap migration 003: reliable sessions, notifications, safety, live updates
-- RUN AFTER schema.sql and migration_002_meetings.sql.
-- HOW: Supabase dashboard -> SQL Editor -> New query -> paste ALL of this -> Run.
-- Safe to run more than once. Does not delete any existing data.
--
-- NOTE FOR THE AUTHOR: this file could NOT be executed where it was written (no database
-- was available). It follows standard PostgreSQL / Supabase patterns, but treat the first
-- run as a test: if Supabase shows an error, copy the exact message and line number.
-- Afterwards run backend/supabase/tests/verify_setup.sql to confirm everything exists.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. PROFILES: privacy + notification preferences
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists discoverable boolean not null default true;
alter table public.profiles add column if not exists notify_prefs jsonb not null
  default '{"requests": true, "messages": true, "sessions": true}'::jsonb;


-- ---------------------------------------------------------------------
-- 2. SAFETY: blocks and reports
-- ---------------------------------------------------------------------
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;
drop policy if exists "blocks read"   on public.blocks;
drop policy if exists "blocks delete" on public.blocks;
create policy "blocks read"   on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "blocks delete" on public.blocks for delete to authenticated using (blocker_id = auth.uid());
-- (Blocking itself goes through the block_user() function below so it can also clean up.)

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  reason      text not null check (reason in ('harassment','spam','fake','inappropriate','unsafe_meeting','other')),
  details     text not null default '' check (char_length(details) <= 500),
  status      text not null default 'open' check (status in ('open','reviewed','closed')),
  created_at  timestamptz not null default now(),
  check (reporter_id <> reported_id)
);
alter table public.reports enable row level security;
drop policy if exists "reports insert" on public.reports;
drop policy if exists "reports read"   on public.reports;
create policy "reports insert" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "reports read"   on public.reports for select to authenticated using (reporter_id = auth.uid());
-- Admins read ALL reports in the dashboard: Table Editor -> reports.

-- True when either person has blocked the other. SECURITY DEFINER so policies can look at
-- other people's blocks without exposing the blocks table itself.
create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;
revoke all on function public.is_blocked(uuid, uuid) from public;
grant execute on function public.is_blocked(uuid, uuid) to authenticated;

-- Block someone: stops requests, messages and sessions both ways, ends the exchange and
-- cancels upcoming sessions between you. The blocked person is NOT notified.
create or replace function public.block_user(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if target = auth.uid() then raise exception 'You cannot block yourself.'; end if;
  insert into public.blocks (blocker_id, blocked_id) values (auth.uid(), target) on conflict do nothing;
  update public.exchange_requests set status = 'rejected'
   where status in ('pending', 'accepted')
     and ((from_user = auth.uid() and to_user = target) or (from_user = target and to_user = auth.uid()));
  update public.sessions set status = 'cancelled'
   where status = 'upcoming'
     and ((creator_id = auth.uid() and partner_id = target) or (creator_id = target and partner_id = auth.uid()));
end $$;
revoke all on function public.block_user(uuid) from public;
grant execute on function public.block_user(uuid) to authenticated;

-- True when `other` has blocked the person who is asking. SECURITY DEFINER so the blocked person
-- can be hidden without being allowed to read the blocks table.
create or replace function public.has_blocked_me(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where blocker_id = other and blocked_id = auth.uid());
$$;
revoke all on function public.has_blocked_me(uuid) from public;
grant execute on function public.has_blocked_me(uuid) to authenticated;

-- Someone who blocked you disappears from your view of the database. (You can still see the people YOU blocked,
-- so you can list and unblock them in Settings.)
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or not public.has_blocked_me(id));


-- ---------------------------------------------------------------------
-- 3. REQUESTS: fix a loophole + one decision per request
-- ---------------------------------------------------------------------
-- Before: a user could insert a request that was already 'accepted'. Now it must start 'pending'.
drop policy if exists "requests insert" on public.exchange_requests;
create policy "requests insert" on public.exchange_requests for insert to authenticated
  with check (from_user = auth.uid() and status = 'pending' and not public.is_blocked(auth.uid(), to_user));

create or replace function public.exchange_requests_rules() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    -- If the other person already asked you, answer that one instead of creating a second request.
    if exists (
      select 1 from public.exchange_requests r
      where r.from_user = new.to_user and r.to_user = new.from_user and r.status in ('pending', 'accepted')) then
      raise exception 'This person has already sent you a request. Open Requests to answer it.';
    end if;
  else
    -- A pending request can be accepted or rejected. After that it can only be ended (rejected).
    if new.status is distinct from old.status and old.status <> 'pending' and new.status <> 'rejected' then
      raise exception 'This request has already been answered.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists exchange_requests_rules_trg on public.exchange_requests;
create trigger exchange_requests_rules_trg before insert or update on public.exchange_requests
  for each row execute function public.exchange_requests_rules();

-- Messages: also refuse when either person blocked the other.
drop policy if exists "messages insert" on public.messages;
create policy "messages insert" on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and not public.is_blocked(auth.uid(), receiver_id)
    and exists (
      select 1 from public.exchange_requests r
      where r.status = 'accepted'
        and ((r.from_user = auth.uid() and r.to_user = receiver_id)
          or (r.to_user = auth.uid() and r.from_user = receiver_id))));


-- ---------------------------------------------------------------------
-- 4. SESSIONS: real time zones, no double booking, safer status rules
-- ---------------------------------------------------------------------
alter table public.sessions add column if not exists time_zone        text    not null default 'Asia/Kolkata';
alter table public.sessions add column if not exists duration_minutes int     not null default 60;
alter table public.sessions add column if not exists starts_at        timestamptz;
alter table public.sessions add column if not exists reminder_sent    boolean not null default false;

-- Existing sessions were saved without a time zone. They are treated as India time (Asia/Kolkata).
-- If your first users were elsewhere, change the zone name below BEFORE running.
update public.sessions set starts_at = (session_date + session_time) at time zone time_zone where starts_at is null;

alter table public.sessions drop constraint if exists sessions_duration_chk;
alter table public.sessions add  constraint sessions_duration_chk check (duration_minutes between 15 and 240);

-- Which columns the website may edit (proposed_by, starts_at, reminder_sent are set by the database).
revoke update on public.sessions from authenticated;
grant  update (title, session_date, session_time, time_zone, duration_minutes, status, meeting_type,
               location_name, location_address, confirmed, meet_url) on public.sessions to authenticated;

-- New sessions must start as upcoming, unconfirmed, with no Meet link, and not involve a blocked person.
drop policy if exists "sessions insert" on public.sessions;
create policy "sessions insert" on public.sessions for insert to authenticated
  with check (
    creator_id = auth.uid() and proposed_by = auth.uid()
    and confirmed = false and status = 'upcoming' and meet_url is null
    and not public.is_blocked(auth.uid(), partner_id)
    and exists (
      select 1 from public.exchange_requests r
      where r.status = 'accepted'
        and ((r.from_user = auth.uid() and r.to_user = partner_id)
          or (r.to_user = auth.uid() and r.from_user = partner_id))));

-- Trigger A (runs first): turn the date + time + zone into one exact moment, starts_at.
create or replace function public.sessions_prepare() returns trigger language plpgsql as $$
declare moved boolean;
begin
  if not exists (select 1 from pg_timezone_names where name = new.time_zone) then
    raise exception 'Unknown time zone: %', new.time_zone;
  end if;
  new.starts_at := (new.session_date + new.session_time) at time zone new.time_zone;

  if tg_op = 'INSERT' then
    moved := true;
  else
    moved := (new.session_date, new.session_time, new.time_zone) is distinct from
             (old.session_date, old.session_time, old.time_zone);
  end if;
  if moved and new.starts_at < now() - interval '5 minutes' then
    raise exception 'The session time must be in the future.';
  end if;
  return new;
end $$;

-- Trigger B: agreement rules (who may confirm, when a session can be completed, frozen sessions).
create or replace function public.sessions_rules() returns trigger language plpgsql as $$
declare actor uuid := auth.uid();
begin
  -- Completed and cancelled sessions are final.
  if old.status <> 'upcoming' then
    if (new.status, new.session_date, new.session_time, new.time_zone, new.duration_minutes, new.meeting_type,
        coalesce(new.location_name, ''), coalesce(new.location_address, ''), new.title, new.confirmed)
       is distinct from
       (old.status, old.session_date, old.session_time, old.time_zone, old.duration_minutes, old.meeting_type,
        coalesce(old.location_name, ''), coalesce(old.location_address, ''), old.title, old.confirmed) then
      raise exception 'This session is already % and can no longer be changed.', old.status;
    end if;
    return new;
  end if;

  if (new.session_date, new.session_time, new.time_zone, new.duration_minutes, new.meeting_type,
      coalesce(new.location_name, ''), coalesce(new.location_address, ''))
     is distinct from
     (old.session_date, old.session_time, old.time_zone, old.duration_minutes, old.meeting_type,
      coalesce(old.location_name, ''), coalesce(old.location_address, '')) then
    -- Changing the time, type or place is a NEW proposal: the other person must confirm again.
    if actor is null then raise exception 'Please sign in first.'; end if;
    new.confirmed       := false;
    new.proposed_by     := actor;
    new.reminder_sent   := false;
    new.google_event_id := null;
    -- The same Meet room can be reused for a new time. It is dropped only if the session is no longer online.
    if new.meeting_type <> 'online' then new.meet_url := null; end if;
  elsif new.confirmed and not old.confirmed then
    if actor is null or actor = old.proposed_by then
      raise exception 'Only the other person can confirm this session.';
    end if;
  elsif old.confirmed and not new.confirmed then
    raise exception 'A confirmed session can only be changed by proposing a new time.';
  end if;

  if new.meet_url is not null and new.meeting_type <> 'online' then
    raise exception 'A Meet link only works for online sessions.';
  end if;
  if new.meet_url is not null and new.meet_url is distinct from old.meet_url and not new.confirmed then
    raise exception 'Confirm the session before adding a Meet link.';
  end if;

  if new.status = 'completed' then
    if not new.confirmed then raise exception 'Confirm the session before marking it completed.'; end if;
    if now() < new.starts_at - interval '10 minutes' then
      raise exception 'You can mark a session completed once it has started.';
    end if;
  end if;
  return new;
end $$;

-- Trigger C: nobody (neither of you) can be booked twice at the same time.
-- SECURITY DEFINER so it can see your partner's other sessions; it only returns a generic message.
create or replace function public.sessions_no_overlap() returns trigger
language plpgsql security definer set search_path = public as $$
declare needs_check boolean;
begin
  if new.status <> 'upcoming' then return new; end if;
  if tg_op = 'INSERT' then
    needs_check := true;
  else
    needs_check := old.status <> 'upcoming'
                or (new.starts_at, new.duration_minutes) is distinct from (old.starts_at, old.duration_minutes);
  end if;
  if needs_check and exists (
    select 1 from public.sessions s
    where s.id <> new.id and s.status = 'upcoming'
      and (s.creator_id in (new.creator_id, new.partner_id) or s.partner_id in (new.creator_id, new.partner_id))
      and s.starts_at < new.starts_at + make_interval(mins => new.duration_minutes)
      and s.starts_at + make_interval(mins => s.duration_minutes) > new.starts_at) then
    raise exception 'You or your partner already have a session at that time. Please pick another time.';
  end if;
  return new;
end $$;

drop trigger if exists sessions_rules_trg   on public.sessions;   -- the old (migration 002) trigger
drop trigger if exists sessions_a_prepare   on public.sessions;
drop trigger if exists sessions_b_rules     on public.sessions;
drop trigger if exists sessions_c_overlap   on public.sessions;
-- Triggers of the same kind run in alphabetical order, hence the a_ b_ c_ prefixes.
create trigger sessions_a_prepare before insert or update on public.sessions
  for each row execute function public.sessions_prepare();
create trigger sessions_b_rules   before update on public.sessions
  for each row execute function public.sessions_rules();
create trigger sessions_c_overlap before insert or update on public.sessions
  for each row execute function public.sessions_no_overlap();


-- ---------------------------------------------------------------------
-- 5. NOTIFICATIONS (created by the database itself, so they cannot be skipped)
-- ---------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  actor_id   uuid references public.profiles(id) on delete set null,
  type       text not null,
  title      text not null default '',
  body       text not null default '',
  link       text not null default '/app/home',
  data       jsonb not null default '{}'::jsonb,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx   on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where read = false;

alter table public.notifications enable row level security;
drop policy if exists "notifications read"   on public.notifications;
drop policy if exists "notifications update" on public.notifications;
drop policy if exists "notifications delete" on public.notifications;
create policy "notifications read"   on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "notifications update" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications delete" on public.notifications for delete to authenticated using (user_id = auth.uid());
revoke update on public.notifications from authenticated;
grant  update (read) on public.notifications to authenticated;    -- you can only mark as read

-- The one function that writes notifications. It respects the person's notification settings
-- and never notifies someone about their own action or about a person who is blocked.
create or replace function public.push_notification(
  p_user uuid, p_actor uuid, p_type text, p_title text, p_body text, p_link text, p_data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare cat text; prefs jsonb; actor_name text;
begin
  if p_user is null or p_user = p_actor then return; end if;
  if p_actor is not null and public.is_blocked(p_user, p_actor) then return; end if;

  cat := case
    when p_type like 'request%' then 'requests'
    when p_type like 'message%' then 'messages'
    when p_type like 'system%'  then null
    else 'sessions' end;
  if cat is not null then
    select notify_prefs into prefs from public.profiles where id = p_user;
    if prefs is not null and coalesce((prefs ->> cat)::boolean, true) = false then return; end if;
  end if;

  select name into actor_name from public.profiles where id = p_actor;
  insert into public.notifications (user_id, actor_id, type, title, body, link, data)
  values (p_user, p_actor, p_type, p_title, p_body, p_link,
          coalesce(p_data, '{}'::jsonb) || jsonb_build_object('actor_name', coalesce(actor_name, 'Someone')));
end $$;
revoke all on function public.push_notification(uuid, uuid, text, text, text, text, jsonb) from public;
revoke all on function public.push_notification(uuid, uuid, text, text, text, text, jsonb) from authenticated;

-- New request / request answered
create or replace function public.notify_on_request() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.push_notification(new.to_user, new.from_user, 'request_received', 'New exchange request', '',
      '/app/requests', jsonb_build_object('offered', new.offered_skill, 'requested', new.requested_skill));
  elsif new.status is distinct from old.status and new.status in ('accepted', 'rejected') then
    perform public.push_notification(new.from_user, new.to_user, 'request_' || new.status,
      case when new.status = 'accepted' then 'Request accepted' else 'Request declined' end, '',
      case when new.status = 'accepted' then '/app/messages' else '/app/requests' end,
      jsonb_build_object('offered', new.offered_skill, 'requested', new.requested_skill));
  end if;
  return new;
end $$;
drop trigger if exists notify_request_ins on public.exchange_requests;
drop trigger if exists notify_request_upd on public.exchange_requests;
create trigger notify_request_ins after insert on public.exchange_requests
  for each row execute function public.notify_on_request();
create trigger notify_request_upd after update of status on public.exchange_requests
  for each row execute function public.notify_on_request();

-- Session proposed / changed / confirmed / cancelled / completed / Meet link added
create or replace function public.notify_on_session() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor uuid := auth.uid(); other uuid; d jsonb;
begin
  d := jsonb_build_object('session_id', new.id, 'title', new.title, 'starts_at', new.starts_at,
                          'meeting_type', new.meeting_type);
  if tg_op = 'INSERT' then
    perform public.push_notification(new.partner_id, new.creator_id, 'session_proposed',
      'New session proposed', '', '/app/sessions', d);
    return new;
  end if;

  other := case when actor = new.creator_id then new.partner_id
                when actor = new.partner_id then new.creator_id
                else null end;
  if other is null then return new; end if;     -- changes made by the system (reminders) notify nobody here

  if new.status = 'cancelled' and old.status <> 'cancelled' then
    perform public.push_notification(other, actor, 'session_cancelled', 'Session cancelled', '', '/app/sessions', d);
  elsif new.status = 'completed' and old.status <> 'completed' then
    perform public.push_notification(other, actor, 'session_completed', 'Session completed', '', '/app/sessions', d);
  elsif new.status = 'upcoming' then
    if (new.session_date, new.session_time, new.time_zone, new.duration_minutes, new.meeting_type,
        coalesce(new.location_name, ''), coalesce(new.location_address, ''))
       is distinct from
       (old.session_date, old.session_time, old.time_zone, old.duration_minutes, old.meeting_type,
        coalesce(old.location_name, ''), coalesce(old.location_address, '')) then
      perform public.push_notification(other, actor, 'session_changed', 'Session change proposed', '', '/app/sessions', d);
    elsif new.confirmed and not old.confirmed then
      perform public.push_notification(other, actor, 'session_confirmed', 'Session confirmed', '', '/app/sessions', d);
    elsif new.meet_url is not null and new.meet_url is distinct from old.meet_url then
      perform public.push_notification(other, actor, 'meet_link_added', 'Google Meet link ready', '', '/app/sessions',
        d || jsonb_build_object('meet_url', new.meet_url));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists notify_session_ins on public.sessions;
drop trigger if exists notify_session_upd on public.sessions;
create trigger notify_session_ins after insert on public.sessions
  for each row execute function public.notify_on_session();
create trigger notify_session_upd after update on public.sessions
  for each row execute function public.notify_on_session();

-- New message. Several unread messages from the same person are merged into ONE notification (with a count)
-- so the bell does not fill up during a long chat.
create or replace function public.notify_on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare existing uuid;
begin
  if public.is_blocked(new.sender_id, new.receiver_id) then return new; end if;
  update public.notifications
     set created_at = now(),
         body = left(new.body, 120),
         data = jsonb_set(data, '{count}', to_jsonb(coalesce((data ->> 'count')::int, 1) + 1))
   where user_id = new.receiver_id and actor_id = new.sender_id
     and type = 'message_received' and read = false
  returning id into existing;
  if existing is null then
    perform public.push_notification(new.receiver_id, new.sender_id, 'message_received', 'New message',
      left(new.body, 120), '/app/messages', jsonb_build_object('count', 1));
  end if;
  return new;
end $$;
drop trigger if exists notify_message_ins on public.messages;
create trigger notify_message_ins after insert on public.messages
  for each row execute function public.notify_on_message();

-- New rating
create or replace function public.notify_on_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.push_notification(new.reviewee_id, new.reviewer_id, 'review_received', 'You got a new rating', '',
    '/app/settings?tab=profile', jsonb_build_object('stars', new.stars, 'session_id', new.session_id));
  return new;
end $$;
drop trigger if exists notify_review_ins on public.reviews;
create trigger notify_review_ins after insert on public.reviews
  for each row execute function public.notify_on_review();

-- "Is everything working?" button in the app: sends you one test notification.
create or replace function public.notify_self_test() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  perform public.push_notification(auth.uid(), null, 'system_test', 'Test notification',
    'If you can read this in the bell, live notifications work.', '/app/notifications', '{}'::jsonb);
end $$;
revoke all on function public.notify_self_test() from public;
grant execute on function public.notify_self_test() to authenticated;

-- Reminders: confirmed sessions starting within 30 minutes. Needs the pg_cron extension (see below).
-- Without it the website still shows a "starting soon" banner while it is open.
create or replace function public.send_session_reminders() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  for r in
    select * from public.sessions
    where status = 'upcoming' and confirmed and not reminder_sent
      and starts_at > now() and starts_at <= now() + interval '30 minutes'
  loop
    perform public.push_notification(r.creator_id, null, 'session_reminder', 'Session starting soon', '',
      '/app/sessions', jsonb_build_object('session_id', r.id, 'title', r.title, 'starts_at', r.starts_at,
                                          'meeting_type', r.meeting_type, 'meet_url', r.meet_url));
    perform public.push_notification(r.partner_id, null, 'session_reminder', 'Session starting soon', '',
      '/app/sessions', jsonb_build_object('session_id', r.id, 'title', r.title, 'starts_at', r.starts_at,
                                          'meeting_type', r.meeting_type, 'meet_url', r.meet_url));
    update public.sessions set reminder_sent = true where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.send_session_reminders() from public;
revoke all on function public.send_session_reminders() from authenticated;

-- Runs the reminder function every 5 minutes IF pg_cron is switched on
-- (Dashboard -> Database -> Extensions -> pg_cron -> enable, then run this migration again).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'skillswap-session-reminders';
    perform cron.schedule('skillswap-session-reminders', '*/5 * * * *', 'select public.send_session_reminders()');
  end if;
end $$;


-- ---------------------------------------------------------------------
-- 6. RATINGS summary (one row per person) so the website does not download every review
-- ---------------------------------------------------------------------
create or replace view public.rating_stats with (security_invoker = true) as
  select reviewee_id as user_id, round(avg(stars)::numeric, 2) as avg_stars, count(*)::int as review_count
  from public.reviews group by reviewee_id;
grant select on public.rating_stats to authenticated;


-- ---------------------------------------------------------------------
-- 7. DELETE MY ACCOUNT (removes the login and, through cascades, all of the person's data)
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;


-- ---------------------------------------------------------------------
-- 8. LIVE UPDATES: tell Supabase Realtime about these tables
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['messages', 'exchange_requests', 'sessions', 'notifications', 'reviews', 'profiles']
  loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
