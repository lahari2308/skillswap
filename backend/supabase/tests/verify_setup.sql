-- =====================================================================
-- SkillSwap: "is my database set up correctly?" check. READ-ONLY, changes nothing.
-- HOW: Supabase dashboard -> SQL Editor -> New query -> paste ALL -> Run.
-- Look at the result table: every row should say PASS. Any FAIL row names what is missing
-- (usually a migration that has not been run yet).
-- =====================================================================

with checks(area, item, ok) as (
  -- tables from schema.sql, migration_003
  select 'table', t, to_regclass('public.' || t) is not null
  from unnest(array['profiles','skills','exchange_requests','messages','sessions','posts','post_likes',
                    'post_comments','groups','group_members','reviews','skill_progress',
                    'notifications','blocks','reports']) as t

  union all
  -- the view added by migration_003
  select 'view', 'rating_stats', to_regclass('public.rating_stats') is not null

  union all
  -- columns added by migration_002 and migration_003
  select 'column', c.tbl || '.' || c.col,
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = c.tbl and column_name = c.col)
  from (values
    ('sessions','meeting_type'), ('sessions','meet_url'), ('sessions','confirmed'), ('sessions','proposed_by'),
    ('sessions','starts_at'), ('sessions','time_zone'), ('sessions','duration_minutes'), ('sessions','reminder_sent'),
    ('profiles','discoverable'), ('profiles','notify_prefs')
  ) as c(tbl, col)

  union all
  -- functions
  select 'function', f, to_regprocedure('public.' || f) is not null
  from unnest(array['is_blocked(uuid,uuid)','block_user(uuid)','delete_my_account()','notify_self_test()',
                    'has_blocked_me(uuid)','push_notification(uuid,uuid,text,text,text,text,jsonb)','send_session_reminders()']) as f

  union all
  -- triggers
  select 'trigger', g,
         exists (select 1 from pg_trigger where tgname = g and not tgisinternal)
  from unnest(array['sessions_a_prepare','sessions_b_rules','sessions_c_overlap','exchange_requests_rules_trg',
                    'notify_request_ins','notify_request_upd','notify_session_ins','notify_session_upd',
                    'notify_message_ins','notify_review_ins']) as g

  union all
  -- the old migration-002 trigger must be gone (migration_003 replaces it)
  select 'trigger', 'sessions_rules_trg is removed',
         not exists (select 1 from pg_trigger where tgname = 'sessions_rules_trg' and not tgisinternal)

  union all
  -- Row Level Security switched on everywhere
  select 'security', 'RLS on ' || r.relname, r.relrowsecurity
  from pg_class r join pg_namespace n on n.oid = r.relnamespace
  where n.nspname = 'public' and r.relkind = 'r'
    and r.relname in ('profiles','exchange_requests','messages','sessions','posts','reviews',
                      'skill_progress','notifications','blocks','reports')

  union all
  -- live updates: these tables must be in the realtime publication
  select 'realtime', t,
         exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t)
  from unnest(array['messages','exchange_requests','sessions','notifications','reviews','profiles']) as t

  union all
  -- storage bucket for profile photos
  select 'storage', 'avatars bucket', exists (select 1 from storage.buckets where id = 'avatars')

  union all
  -- the new insert rule: a request must start as pending (closes an old loophole)
  select 'policy', 'requests insert requires pending',
         exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'exchange_requests'
                 and policyname = 'requests insert' and with_check like '%pending%')
)
select area, item, case when ok then 'PASS' else 'FAIL' end as result
from checks
order by (case when ok then 1 else 0 end), area, item;

-- Optional extras (not part of PASS/FAIL):
--   select * from pg_extension where extname = 'pg_cron';      -- one row = session reminders run every 5 minutes
--   select * from cron.job where jobname = 'skillswap-session-reminders';
