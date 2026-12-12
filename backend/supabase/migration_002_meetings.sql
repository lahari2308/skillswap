-- =====================================================================
-- SkillSwap migration 002: online (Google Meet) + offline (in person) sessions, agreement flow
-- RUN AFTER schema.sql. Supabase dashboard -> SQL Editor -> New query -> paste ALL -> Run.
-- Safe to run more than once. Does not delete any existing data.
-- =====================================================================

-- 1. New columns on sessions
alter table public.sessions add column if not exists meeting_type     text    not null default 'online';
alter table public.sessions add column if not exists location_name    text;
alter table public.sessions add column if not exists location_address text;
alter table public.sessions add column if not exists meet_url         text;
alter table public.sessions add column if not exists google_event_id  text;
alter table public.sessions add column if not exists proposed_by      uuid references public.profiles(id) on delete set null;
alter table public.sessions add column if not exists confirmed        boolean not null default false;

-- Sessions that already existed keep working: treat them as already agreed.
update public.sessions set confirmed = true, proposed_by = creator_id where proposed_by is null;

-- 2. Data rules
alter table public.sessions drop constraint if exists sessions_meeting_type_chk;
alter table public.sessions add  constraint sessions_meeting_type_chk check (meeting_type in ('online','offline'));

alter table public.sessions drop constraint if exists sessions_offline_place_chk;
alter table public.sessions add  constraint sessions_offline_place_chk
  check (meeting_type = 'online' or char_length(coalesce(location_name, '')) >= 3);

-- Only real Google Meet links (https://meet.google.com/abc-defg-hij) can be stored.
alter table public.sessions drop constraint if exists sessions_meet_url_chk;
alter table public.sessions add  constraint sessions_meet_url_chk
  check (meet_url is null or meet_url ~* '^https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}$');

-- 3. Who may create a session: you, as proposer, with someone whose exchange request is ACCEPTED.
drop policy if exists "sessions insert" on public.sessions;
create policy "sessions insert" on public.sessions for insert to authenticated
  with check (
    creator_id = auth.uid() and proposed_by = auth.uid() and confirmed = false and meet_url is null
    and exists (
      select 1 from public.exchange_requests r
      where r.status = 'accepted'
        and ((r.from_user = auth.uid() and r.to_user = partner_id)
          or (r.to_user = auth.uid() and r.from_user = partner_id))));

-- 4. Which columns may be edited from the website (proposed_by is NOT editable, the trigger sets it)
revoke update on public.sessions from authenticated;
grant  update (title, session_date, session_time, status, meeting_type, location_name, location_address,
               confirmed, meet_url, google_event_id) on public.sessions to authenticated;

-- 5. Agreement rules, enforced in the database (cannot be bypassed from the browser)
create or replace function public.sessions_rules() returns trigger language plpgsql as $$
begin
  -- Changing the date, time, type or place = a new proposal that the OTHER person must confirm again.
  if (new.session_date, new.session_time, new.meeting_type, coalesce(new.location_name, ''), coalesce(new.location_address, ''))
     is distinct from
     (old.session_date, old.session_time, old.meeting_type, coalesce(old.location_name, ''), coalesce(old.location_address, '')) then
    new.confirmed       := false;
    new.proposed_by     := auth.uid();
    new.meet_url        := null;
    new.google_event_id := null;
  elsif new.confirmed and not old.confirmed then
    -- Only the person who did NOT propose it can confirm.
    if auth.uid() is null or auth.uid() = old.proposed_by then
      raise exception 'Only the other person can confirm this session.';
    end if;
  end if;

  if new.meet_url is not null and (not new.confirmed or new.meeting_type <> 'online') then
    raise exception 'A Meet link can only be added to a confirmed online session.';
  end if;

  if new.status = 'completed' and old.status <> 'completed' and not new.confirmed then
    raise exception 'Confirm the session before marking it completed.';
  end if;
  return new;
end $$;

drop trigger if exists sessions_rules_trg on public.sessions;
create trigger sessions_rules_trg before update on public.sessions
  for each row execute function public.sessions_rules();
