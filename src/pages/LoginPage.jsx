import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, ArrowLeft, Check, Circle } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import { PASSWORD_RULES, validatePassword } from '../lib/passwordRules.js'
import Button from '../components/Button.jsx'
import useAuth from '../hooks/useAuth.js'
import { friendlyAuth } from '../lib/errors.js'
import { PHONE_LOGIN_ENABLED } from '../config.js'

/** Real login with Supabase Auth. After success, App.jsx redirects to Profile Setup or the dashboard. */
export default function LoginPage() {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, sendPhoneOtp, verifyPhoneOtp, resetPassword } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')       // login | signup
  const [method, setMethod] = useState('email')   // email | mobile
  const [cc, setCc] = useState('+91')
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (seconds <= 0) return
    const t = setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => clearTimeout(t)
  }, [seconds])

  const needTerms = () => (mode === 'signup' && !terms ? 'Please accept the terms to continue.' : '')
  const run = async (fn) => {         // shows "busy" and turns Supabase errors into messages
    setBusy(true); setMessage('')
    const { error } = (await fn()) || {}
    setBusy(false)
    if (error) setErrors({ form: friendlyAuth(error.message) })
    return !error
  }

  const googleLogin = async () => {
    const t = needTerms(); if (t) return setErrors({ terms: t })
    setErrors({}); await run(() => signInWithGoogle())   // page redirects to Google
  }

  const sendOtp = async () => {
    const e = {}
    if (!/^\d{10}$/.test(phone)) e.phone = 'Enter a valid 10-digit mobile number.'
    if (needTerms()) e.terms = needTerms()
    setErrors(e); if (Object.keys(e).length) return
    if (await run(() => sendPhoneOtp(cc + phone))) { setOtpSent(true); setSeconds(30); setOtp(''); setMessage('OTP sent to ' + cc + phone) }
  }
  const verifyOtp = async () => { setErrors({}); await run(() => verifyPhoneOtp(cc + phone, otp)) }

  const submitEmail = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = 'Enter a valid email address.'
    if (mode === 'login') {
      if (!password) e.password = 'Enter your password.'      // old accounts keep working, no strength check on login
    } else {
      const msg = validatePassword(password)
      if (msg) e.password = msg
      if (!confirm) e.confirm = 'Please re-enter your password.'
      else if (confirm !== password) e.confirm = 'Passwords do not match.'
    }
    if (needTerms()) e.terms = needTerms()
    setErrors(e); if (Object.keys(e).length) return
    if (mode === 'login') return void (await run(() => signInWithEmail(email, password)))
    setBusy(true)
    const { data, error } = await signUpWithEmail(email, password)
    setBusy(false)
    if (error) return setErrors({ form: friendlyAuth(error.message) })
    if (!data.session) setMessage('Check your email and click the confirmation link, then log in.')
  }

  const forgot = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErrors({ email: 'Enter your email first.' })
    if (await run(() => resetPassword(email))) setMessage('Password reset email sent. Check your inbox.')
  }

  const Terms = () => mode === 'signup' && (
    <div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={terms} onChange={(e) => setTerms(e.target.checked)} />I agree to the <Link to="/terms" target="_blank" className="font-semibold text-royal underline">Terms</Link> and <Link to="/privacy" target="_blank" className="font-semibold text-royal underline">Privacy Policy</Link>, and I am 18 or older.</label>
      {errors.terms && <p className="error-text">{errors.terms}</p>}
    </div>
  )

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-md p-6 sm:p-8">
        <button onClick={() => navigate('/')} className="mb-4 flex items-center gap-1 text-sm text-muted hover:text-royal"><ArrowLeft size={16} />Back</button>
        <div className="mb-5"><Logo /></div>

        <div className="mb-5 grid grid-cols-2 rounded-xl bg-royal-light p-1 text-sm font-semibold">
          {['login', 'signup'].map((m) => (
            <button key={m} onClick={() => { setMode(m); setErrors({}); setMessage(''); setConfirm('') }} className={`rounded-lg py-2 ${mode === m ? 'bg-white text-royal shadow-sm' : 'text-muted'}`}>{m === 'login' ? 'Log in' : 'Sign up'}</button>
          ))}
        </div>

        <Button variant="secondary" className="w-full" onClick={googleLogin} disabled={busy}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.9-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          Continue with Google
        </Button>

        <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-slate-200" />or<span className="h-px flex-1 bg-slate-200" /></div>

        <div className="mb-4 flex gap-4 text-sm font-semibold">
          {[['email', 'Use Email'], ...(PHONE_LOGIN_ENABLED ? [['mobile', 'Continue with Mobile Number']] : [])].map(([k, l]) => (
            <button key={k} onClick={() => { setMethod(k); setErrors({}); setMessage('') }} className={method === k ? 'text-royal underline underline-offset-4' : 'text-muted'}>{l}</button>
          ))}
        </div>

        {errors.form && <p className="mb-3 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{errors.form}</p>}
        {message && <p className="mb-3 rounded-xl bg-royal-light p-3 text-sm font-medium text-royal-dark">{message}</p>}

        {method === 'mobile' ? (
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="phone">Mobile number</label>
              <div className="flex gap-2">
                <select className="input !w-24" value={cc} onChange={(e) => setCc(e.target.value)} aria-label="Country code">
                  {['+91', '+1', '+44', '+61', '+971', '+65'].map((c) => <option key={c}>{c}</option>)}
                </select>
                <input id="phone" className="input" inputMode="numeric" maxLength={10} placeholder="9876543210" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} disabled={otpSent} />
              </div>
              {errors.phone && <p className="error-text">{errors.phone}</p>}
            </div>
            {!otpSent ? (<><Terms /><Button className="w-full" onClick={sendOtp} disabled={busy}>Send OTP</Button></>) : (
              <div className="space-y-3">
                <div>
                  <label className="label" htmlFor="otp">Enter the OTP</label>
                  <input id="otp" className="input text-center tracking-[0.5em]" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
                </div>
                <Button className="w-full" onClick={verifyOtp} disabled={otp.length < 6 || busy}>Verify and continue</Button>
                <div className="flex justify-between text-sm">
                  <button className="text-muted hover:text-royal" onClick={() => { setOtpSent(false); setOtp('') }}>Change number</button>
                  <button className="font-semibold text-royal disabled:text-muted" disabled={seconds > 0 || busy} onClick={sendOtp}>{seconds > 0 ? `Resend OTP in ${seconds}s` : 'Resend OTP'}</button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={submitEmail} className="space-y-4" noValidate>
            <div><label className="label" htmlFor="email">Email address</label>
              <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
              {errors.email && <p className="error-text">{errors.email}</p>}</div>
            <div><label className="label" htmlFor="pw">Password</label>
              <div className="relative">
                <input id="pw" type={showPw ? 'text' : 'password'} className="input pr-11" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="absolute right-3 top-2.5 text-muted" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'}>{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
              {errors.password && <p className="error-text">{errors.password}</p>}
              {mode === 'signup' && (
                <ul className="mt-2 space-y-1" aria-label="Password requirements">
                  {PASSWORD_RULES.map((r) => {
                    const ok = r.test(password)
                    return (
                      <li key={r.id} className={`flex items-center gap-2 text-xs ${ok ? 'font-semibold text-emerald-700' : 'text-muted'}`}>
                        {ok ? <Check size={14} /> : <Circle size={14} />}{r.label}
                      </li>
                    )
                  })}
                </ul>
              )}
              {mode === 'login' && <button type="button" className="mt-2 text-xs font-semibold text-royal" onClick={forgot}>Forgot password?</button>}
            </div>
            {mode === 'signup' && (
              <div><label className="label" htmlFor="confirm">Confirm password</label>
                <div className="relative">
                  <input id="confirm" type={showConfirm ? 'text' : 'password'} className="input pr-11" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
                  <button type="button" className="absolute right-3 top-2.5 text-muted" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? 'Hide password' : 'Show password'}>{showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </div>
                {errors.confirm && <p className="error-text">{errors.confirm}</p>}
                {!errors.confirm && confirm && confirm === password && <p className="mt-1 text-xs font-semibold text-emerald-700">Passwords match</p>}
              </div>
            )}
            <Terms />
            <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}</Button>
          </form>
        )}
      </motion.div>
    </div>
  )
}
