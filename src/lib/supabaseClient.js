import { createClient } from '@supabase/supabase-js'

// These two values come from your .env file (see .env.example).
// The anon / publishable key is PUBLIC by design. Row Level Security in the database protects the data.
// NEVER put the "service_role" key in this project.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && key)

export const supabase = isSupabaseConfigured
  ? createClient(url, key, {
      // pkce makes login redirects use ?code=... which works with HashRouter (#/ routes)
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null
