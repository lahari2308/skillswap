// Password rules used on the Sign up form. Each rule has a label (shown as a live checklist) and a test.
export const PASSWORD_RULES = [
  { id: 'len', short: 'at least 8 characters', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', short: 'an uppercase letter (A-Z)', label: 'One uppercase letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', short: 'a lowercase letter (a-z)', label: 'One lowercase letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'number', short: 'a number (0-9)', label: 'One number (0-9)', test: (p) => /\d/.test(p) },
  { id: 'special', short: 'a special character (e.g. ! @ # $ %)', label: 'One special character (e.g. ! @ # $ %)', test: (p) => /[^A-Za-z0-9\s]/.test(p) },
]

// Returns '' when the password is fine, otherwise a clear message listing what is missing.
export function validatePassword(p) {
  if (/\s/.test(p)) return 'Password cannot contain spaces.'
  if (p.length > 72) return 'Password must be 72 characters or fewer.'
  const missing = PASSWORD_RULES.filter((r) => !r.test(p)).map((r) => r.short)
  return missing.length ? 'Password still needs: ' + missing.join('; ') + '.' : ''
}
