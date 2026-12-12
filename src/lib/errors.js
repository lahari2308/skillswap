// Turns technical errors into sentences a student can act on.

/** Database / API errors (Supabase). */
export function friendly(e) {
  const msg = String(e?.message || '')
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return 'Cannot reach the server. Check your internet connection and try again.'
  if (e?.code === '23505') return 'That already exists.'
  if (e?.code === '42501' || /row-level security/i.test(msg)) return 'You are not allowed to do that.'
  if (e?.code === '42P01' || /relation .* does not exist|could not find the .* column|schema cache/i.test(msg)) {
    return 'The database is missing a recent update. Run the newest migration file in Supabase (see GUIDE.md, Part M).'
  }
  // Messages written inside our own database rules (raise exception ...) are already friendly: show them as they are.
  return msg || 'Something went wrong.'
}

/** Login / sign-up errors (Supabase Auth). */
export function friendlyAuth(message) {
  const m = String(message || '')
  if (/rate limit|too many requests|over_email_send_rate_limit/i.test(m)) {
    return 'Too many emails were sent in a short time. Wait a few minutes and try again. (Supabase\'s built-in email is limited; a real email sender fixes this: GUIDE.md, Part O.)'
  }
  if (/invalid login credentials/i.test(m)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first. Open the link we sent you (check spam too).'
  if (/user already registered|already been registered/i.test(m)) return 'An account with this email already exists. Try logging in, or use "Forgot password".'
  if (/failed to fetch|networkerror|load failed/i.test(m)) return 'Cannot reach the server. Check your internet connection and try again.'
  if (/same password|different from the old/i.test(m)) return 'Please choose a password you have not used before.'
  if (/provider is not enabled|unsupported provider/i.test(m)) return 'This sign-in method is not switched on yet in Supabase.'
  return m || 'Something went wrong. Please try again.'
}
