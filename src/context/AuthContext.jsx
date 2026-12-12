import { createContext, useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js'
import { fetchProfile, upsertProfile, uploadAvatar, removeAvatar, updateProfileSettings, deleteMyAccount } from '../lib/api.js'
import { friendly } from '../lib/errors.js'

export const AuthContext = createContext(null)

/** Real authentication with Supabase Auth (Google, phone OTP, email + password). */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  // true while the person arrived from a "reset password" email and still has to choose a new password
  const [recovery, setRecovery] = useState(false)
  const lastId = useRef(null)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true

    const apply = async (session) => {
      const u = session?.user ?? null
      if (!u) { lastId.current = null; setUser(null); setProfile(null); setLoading(false); return }
      if (u.id === lastId.current) return            // same user (e.g. token refresh): nothing to reload
      lastId.current = u.id
      setLoading(true)
      setUser({ id: u.id, email: u.email, phone: u.phone, name: u.user_metadata?.full_name || u.user_metadata?.name || '' })
      try { const p = await fetchProfile(u.id); if (active) setProfile(p) } catch (e) { console.error('Profile load failed', e) }
      if (active) setLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => apply(data.session))
    // setTimeout avoids a known Supabase deadlock when awaiting inside this callback
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)   // the person clicked the link in the reset email
      setTimeout(() => apply(session), 0)
    })
    return () => { active = false; sub.subscription.unsubscribe() }
  }, [])

  // Each of these returns { data, error } so the login page can show error messages.
  const signInWithGoogle = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
  const signInWithEmail = (email, password) => supabase.auth.signInWithPassword({ email, password })
  const signUpWithEmail = (email, password) => supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
  const sendPhoneOtp = (phone) => supabase.auth.signInWithOtp({ phone })
  const verifyPhoneOtp = (phone, token) => supabase.auth.verifyOtp({ phone, token, type: 'sms' })
  const resetPassword = (email) => supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
  // Sets a new password for the signed-in person (used after the reset email AND in Settings > Account).
  const updatePassword = async (password) => {
    const res = await supabase.auth.updateUser({ password })
    if (!res.error) setRecovery(false)
    return res
  }

  // Saves to the database. Returns true on success so the form knows when to move on.
  const saveProfile = async (data) => {
    try {
      const clean = { ...data, learn: data.learn.map((l) => (typeof l === 'string' ? l : l.skill)) }
      if (clean.photo && clean.photo.startsWith('data:')) clean.photo = await uploadAvatar(user.id, clean.photo)
      setProfile(await upsertProfile(user.id, clean))
      return true
    } catch (e) {
      console.error(e)
      alert('Could not save your profile: ' + friendly(e))
      return false
    }
  }

  // Privacy + notification switches. patch uses database column names, e.g. { discoverable: false }.
  const saveSettings = async (patch) => {
    try { setProfile(await updateProfileSettings(user.id, patch)); return true } catch (e) { console.error(e); return false }
  }

  const logout = async () => { await supabase.auth.signOut(); lastId.current = null; setUser(null); setProfile(null); setRecovery(false) }

  // Permanently deletes the person's login and ALL of their data (profile, requests, messages, sessions, posts...).
  const deleteAccount = async () => {
    try { await removeAvatar(user.id) } catch { /* no photo, or already gone */ }
    await deleteMyAccount()                                   // throws if the database refuses
    try { await supabase.auth.signOut({ scope: 'local' }) } catch { /* the login no longer exists */ }
    lastId.current = null; setUser(null); setProfile(null); setRecovery(false)
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, recovery, isSupabaseConfigured, signInWithGoogle, signInWithEmail, signUpWithEmail,
      sendPhoneOtp, verifyPhoneOtp, resetPassword, updatePassword, saveProfile, saveSettings, logout, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  )
}
