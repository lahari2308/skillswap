// One place for settings that are the same across the whole website.
// Values that come from .env start with VITE_ (see .env.example). They are PUBLIC: never put secrets here.
const env = import.meta.env || {}

export const APP_NAME = 'SkillSwap'

// Shown on the Contact page and in the legal pages. Set VITE_SUPPORT_EMAIL in .env to a mailbox you read.
export const SUPPORT_EMAIL = String(env.VITE_SUPPORT_EMAIL || '').trim()
// Who runs the site (your name, college club or company). Shown in the Terms and Privacy Policy.
export const OPERATOR_NAME = String(env.VITE_OPERATOR_NAME || '').trim() || 'the SkillSwap team'

// Phone (SMS) login needs a paid SMS provider in Supabase. It stays hidden until you turn it on.
export const PHONE_LOGIN_ENABLED = String(env.VITE_ENABLE_PHONE_LOGIN || '') === 'true'

// How many cards / posts / notifications are shown before "Show more".
export const PAGE_SIZE = 12

export const MIN_AGE = 18
export const LEGAL_UPDATED = 'November 2026'
