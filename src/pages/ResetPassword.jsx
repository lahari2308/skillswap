import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Circle, Eye, EyeOff } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import Button from '../components/Button.jsx'
import useAuth from '../hooks/useAuth.js'
import { PASSWORD_RULES, validatePassword } from '../lib/passwordRules.js'
import { friendlyAuth } from '../lib/errors.js'

/** Page opened from the "reset password" email. Choose a new password and continue. */
export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (ev) => {
    ev.preventDefault()
    const msg = validatePassword(password)
    if (msg) return setError(msg)
    if (confirm !== password) return setError('Passwords do not match.')
    setBusy(true); setError('')
    const { error: err } = await updatePassword(password)
    setBusy(false)
    if (err) return setError(friendlyAuth(err.message))
    navigate('/app/home', { replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="card w-full max-w-md space-y-4 p-6 sm:p-8">
        <Logo />
        <h1 className="text-xl font-extrabold">Choose a new password</h1>
        {loading ? <p className="text-sm text-muted">Checking your link...</p> : !user ? (
          <>
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">This reset link has expired or was already used. Go to the login page and choose "Forgot password" to get a new one.</p>
            <Button className="w-full" onClick={() => navigate('/login')}>Back to log in</Button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
            <div>
              <label className="label" htmlFor="np">New password</label>
              <div className="relative">
                <input id="np" type={show ? 'text' : 'password'} autoComplete="new-password" className="input pr-11" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="absolute right-3 top-2.5 text-muted" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
              <ul className="mt-2 space-y-1" aria-label="Password requirements">
                {PASSWORD_RULES.map((r) => { const ok = r.test(password); return <li key={r.id} className={`flex items-center gap-2 text-xs ${ok ? 'font-semibold text-emerald-700' : 'text-muted'}`}>{ok ? <Check size={14} /> : <Circle size={14} />}{r.label}</li> })}
              </ul>
            </div>
            <div><label className="label" htmlFor="cp">Confirm new password</label>
              <input id="cp" type={show ? 'text' : 'password'} autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
            <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving...' : 'Save new password'}</Button>
          </form>
        )}
      </div>
    </div>
  )
}
