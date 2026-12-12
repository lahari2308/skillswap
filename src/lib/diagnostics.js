// "Setup check": tests the REAL Supabase project the website is connected to, as the signed-in person.
// Each check returns { id, label, ok, detail, fix }. Used by Settings > Help and support > Run setup check.
import { supabase } from './supabaseClient.js'
import { isMeetConfigured } from './googleMeet.js'

const TABLES = ['profiles', 'exchange_requests', 'messages', 'sessions', 'posts', 'groups', 'reviews', 'skill_progress', 'notifications', 'blocks', 'reports']
const MIGRATION = 'Run backend/supabase/migration_003_upgrade.sql in the Supabase SQL Editor (GUIDE.md, Part M).'

const withTimeout = (promise, ms, label) => Promise.race([
  promise, new Promise((_, reject) => setTimeout(() => reject(new Error(label + ' timed out')), ms)),
])

async function tableCheck(name) {
  const { error } = await supabase.from(name).select('*', { count: 'exact', head: true })
  return { id: 'table-' + name, label: `Table "${name}" is reachable`, ok: !error, detail: error ? error.message : '',
    fix: error ? (['notifications', 'blocks', 'reports'].includes(name) ? MIGRATION : 'Run backend/supabase/schema.sql (GUIDE.md, Part B).') : '' }
}

/** Waits for the live connection to say SUBSCRIBED. */
function realtimeCheck() {
  return new Promise((resolve) => {
    const channel = supabase.channel('diag-' + Math.random().toString(36).slice(2))
    const done = (ok, detail) => { clearTimeout(timer); supabase.removeChannel(channel); resolve({ id: 'realtime', label: 'Live connection (Realtime) works', ok, detail, fix: ok ? '' : 'Check your internet. In Supabase: Project Settings > API > make sure Realtime is enabled.' }) }
    const timer = setTimeout(() => done(false, 'No answer from Realtime after 8 seconds.'), 8000)
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') done(true, '')
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') done(false, status)
    })
  })
}

export async function runDiagnostics(userId) {
  const results = []
  const add = (r) => results.push(r)

  add({ id: 'session', label: 'You are signed in', ok: !!userId, detail: '', fix: 'Log in again.' })
  for (const t of TABLES) {
    try { add(await withTimeout(tableCheck(t), 10000, t)) } catch (e) { add({ id: 'table-' + t, label: `Table "${t}" is reachable`, ok: false, detail: e.message, fix: 'Check your internet connection.' }) }
  }

  // Columns that come from migrations 002 and 003
  const cols = await supabase.from('sessions').select('starts_at,time_zone,duration_minutes,meet_url,confirmed').limit(1)
  add({ id: 'cols', label: 'Sessions have time zone and Meet columns', ok: !cols.error, detail: cols.error?.message || '', fix: cols.error ? MIGRATION : '' })
  const prof = await supabase.from('profiles').select('discoverable,notify_prefs').limit(1)
  add({ id: 'profcols', label: 'Profiles have privacy and notification settings', ok: !prof.error, detail: prof.error?.message || '', fix: prof.error ? MIGRATION : '' })

  // Database functions
  const blocked = await supabase.rpc('is_blocked', { a: userId, b: userId })
  add({ id: 'rpc', label: 'Safety functions exist (block / report)', ok: !blocked.error, detail: blocked.error?.message || '', fix: blocked.error ? MIGRATION : '' })
  const stats = await supabase.from('rating_stats').select('*', { count: 'exact', head: true })
  add({ id: 'ratings', label: 'Ratings summary view exists', ok: !stats.error, detail: stats.error?.message || '', fix: stats.error ? MIGRATION : '' })

  // Storage
  const bucket = await supabase.storage.from('avatars').list(userId, { limit: 1 })
  add({ id: 'storage', label: 'Profile photo storage is reachable', ok: !bucket.error, detail: bucket.error?.message || '', fix: bucket.error ? 'Run schema.sql (it creates the "avatars" bucket).' : '' })

  add(await realtimeCheck())

  add({ id: 'google-id', label: 'Google Client ID is set in .env', ok: isMeetConfigured, detail: '', fix: isMeetConfigured ? '' : 'Set VITE_GOOGLE_CLIENT_ID (GUIDE.md, Part N) and restart npm run dev. Without it people can still paste a Meet link.' })
  return results
}
