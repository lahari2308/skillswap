import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Check, Circle } from 'lucide-react'
import useAuth from '../hooks/useAuth.js'
import { useApp } from '../context/AppContext.jsx'
import { getUser } from '../data/demoUsers.js'
import Avatar from '../components/Avatar.jsx'
import Button from '../components/Button.jsx'
import Modal from '../components/Modal.jsx'
import SetupCheck from '../components/SetupCheck.jsx'
import ProfileSetup from './ProfileSetup.jsx'
import { RatingSummary } from '../components/StarRating.jsx'
import { PASSWORD_RULES, validatePassword } from '../lib/passwordRules.js'
import { askBrowserAlerts, browserAlertsState } from '../lib/notifications.js'
import { friendly, friendlyAuth } from '../lib/errors.js'
import { SUPPORT_EMAIL } from '../config.js'

const tabs = [['profile', 'My Profile'], ['edit', 'Edit Profile'], ['notifications', 'Notifications'], ['privacy', 'Privacy and safety'], ['account', 'Account Settings'], ['help', 'Help and Support']]

const Switch = ({ label, hint, checked, onChange }) => (
  <label className="flex items-center justify-between gap-4 text-sm font-medium">
    <span>{label}{hint && <span className="block text-xs font-normal text-muted">{hint}</span>}</span>
    <input type="checkbox" className="h-4 w-4" checked={checked} onChange={(e) => onChange(e.target.checked)} />
  </label>
)

/** Opened from the avatar dropdown: /app/settings?tab=profile|edit|notifications|privacy|account|help */
export default function Settings() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'profile'
  const { user, profile, saveSettings, logout, updatePassword, deleteAccount } = useAuth()
  const { toast, blockedIds, unblockPerson } = useApp()
  const navigate = useNavigate()
  const [alerts, setAlerts] = useState(browserAlertsState())
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [pwMsg, setPwMsg] = useState({ error: '', ok: false }); const [pwBusy, setPwBusy] = useState(false)
  const [delOpen, setDelOpen] = useState(false); const [delText, setDelText] = useState(''); const [delBusy, setDelBusy] = useState(false)

  const prefs = profile.notifyPrefs
  const setPref = async (k, v) => { toast((await saveSettings({ notify_prefs: { ...prefs, [k]: v } })) ? 'Preference saved' : 'Could not save. Run the latest migration (GUIDE.md, Part M).', 'info') }
  const setDiscoverable = async (v) => { toast((await saveSettings({ discoverable: v })) ? (v ? 'You are visible in Explore and Matches.' : 'You are hidden from Explore and Matches.') : 'Could not save. Run the latest migration (GUIDE.md, Part M).', 'info') }
  const enableAlerts = async () => setAlerts(await askBrowserAlerts())

  const changePassword = async () => {
    const msg = validatePassword(pw)
    if (msg) return setPwMsg({ error: msg, ok: false })
    if (pw !== pw2) return setPwMsg({ error: 'Passwords do not match.', ok: false })
    setPwBusy(true)
    const { error } = await updatePassword(pw)
    setPwBusy(false)
    if (error) return setPwMsg({ error: friendlyAuth(error.message), ok: false })
    setPw(''); setPw2(''); setPwMsg({ error: '', ok: true })
  }
  const doDelete = async () => {
    setDelBusy(true)
    try { await deleteAccount(); navigate('/', { replace: true }) } catch (e) { toast(friendly(e), 'error', 6000); setDelBusy(false) }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Settings</h1>
      <div className="flex gap-2 overflow-x-auto">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setParams({ tab: k })} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-royal text-white' : 'bg-white text-muted shadow-soft'}`}>{l}</button>)}
      </div>

      {tab === 'profile' && (
        <div className="card space-y-3 p-6">
          <div className="flex items-center gap-4"><Avatar name={profile.name} src={profile.photo} size="h-20 w-20" text="text-xl" />
            <div><h2 className="text-xl font-bold">{profile.name}</h2><p className="text-sm text-muted">{profile.college} · {profile.dept} · {profile.year}</p></div></div>
          <p className="text-sm">{profile.bio}</p>
          <div><span className="text-sm font-semibold">Your rating: </span><RatingSummary userId="me" /></div>
          <div className="flex flex-wrap gap-2">{profile.teach.map((t) => <span key={t.skill} className="chip">Teaches {t.skill} ({t.level})</span>)}</div>
          <div className="flex flex-wrap gap-2">{profile.learn.map((l) => <span key={l.skill || l} className="rounded-full border px-2.5 py-1 text-xs">Learning {l.skill || l}</span>)}</div>
          <p className="text-sm text-muted">{profile.mode} · {profile.days.join(', ')} · {profile.duration}</p>
          <Button onClick={() => setParams({ tab: 'edit' })}>Edit profile</Button>
        </div>
      )}

      {tab === 'edit' && <ProfileSetup initial={profile} onDone={() => { toast('Profile updated'); setParams({ tab: 'profile' }) }} />}

      {tab === 'notifications' && (
        <div className="card space-y-4 p-6">
          <p className="text-sm text-muted">Choose what appears in your bell and as pop-ups. Changes apply immediately.</p>
          <Switch label="Exchange requests" hint="Someone sends you a request, or answers yours" checked={prefs.requests} onChange={(v) => setPref('requests', v)} />
          <Switch label="Messages" hint="New chat messages (several in a row become one notification)" checked={prefs.messages} onChange={(v) => setPref('messages', v)} />
          <Switch label="Sessions" hint="Proposed, changed, confirmed, cancelled, completed, Meet link ready, reminders and ratings" checked={prefs.sessions} onChange={(v) => setPref('sessions', v)} />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
            <span>Desktop alerts when SkillSwap is open in a background tab: <b>{alerts === 'granted' ? 'on' : alerts === 'denied' ? 'blocked in your browser' : alerts === 'unsupported' ? 'not supported here' : 'off'}</b></span>
            {alerts === 'default' && <Button variant="secondary" onClick={enableAlerts}>Turn on</Button>}
          </div>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="space-y-4">
          <div className="card space-y-4 p-6">
            <h2 className="font-bold">Who can find you</h2>
            <Switch label="Show me in Explore and Matches" hint="Turn off to stay hidden from discovery. People you already have a request with can still see your profile. Signed-in students can see public profile fields; see the Privacy Policy." checked={profile.discoverable} onChange={setDiscoverable} />
            <p className="text-xs text-muted">Read how your data is used in the <Link className="font-semibold text-royal" to="/privacy">Privacy Policy</Link>.</p>
          </div>
          <div className="card space-y-3 p-6">
            <h2 className="font-bold">Blocked people</h2>
            {blockedIds.length === 0 ? <p className="text-sm text-muted">You have not blocked anyone. To block or report, open someone's profile or chat.</p> : blockedIds.map((id) => (
              <div key={id} className="flex items-center justify-between gap-2 border-b py-2 text-sm last:border-0">
                <span className="flex items-center gap-2"><Avatar name={getUser(id).name} size="h-8 w-8" text="text-xs" />{getUser(id).name}</span>
                <Button variant="secondary" className="!px-3 !py-1.5" onClick={() => unblockPerson(id)}>Unblock</Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'account' && (
        <div className="space-y-4">
          <div className="card space-y-3 p-6">
            <p className="text-sm"><b>Signed in with:</b> {user.email || user.phone || 'Google'}</p>
            <Button variant="secondary" onClick={async () => { await logout(); navigate('/') }}>Sign out</Button>
          </div>
          {user.email && (
            <div className="card space-y-3 p-6">
              <h2 className="font-bold">Change password</h2>
              {pwMsg.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{pwMsg.error}</p>}
              {pwMsg.ok && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Password updated.</p>}
              <input type="password" autoComplete="new-password" className="input" placeholder="New password" value={pw} onChange={(e) => { setPw(e.target.value); setPwMsg({ error: '', ok: false }) }} aria-label="New password" />
              <ul className="space-y-1">{PASSWORD_RULES.map((r) => { const ok = r.test(pw); return <li key={r.id} className={`flex items-center gap-2 text-xs ${ok ? 'font-semibold text-emerald-700' : 'text-muted'}`}>{ok ? <Check size={14} /> : <Circle size={14} />}{r.label}</li> })}</ul>
              <input type="password" autoComplete="new-password" className="input" placeholder="Confirm new password" value={pw2} onChange={(e) => setPw2(e.target.value)} aria-label="Confirm new password" />
              <Button onClick={changePassword} disabled={pwBusy}>{pwBusy ? 'Saving...' : 'Update password'}</Button>
            </div>
          )}
          <div className="card space-y-3 border-red-100 p-6">
            <h2 className="font-bold text-red-600">Delete my account</h2>
            <p className="text-sm text-muted">Permanently removes your login, profile, photo, requests, messages, sessions, posts, ratings and progress. This cannot be undone.</p>
            <Button variant="danger" onClick={() => { setDelText(''); setDelOpen(true) }}>Delete my account</Button>
          </div>
        </div>
      )}

      {tab === 'help' && (
        <div className="card space-y-3 p-6 text-sm">
          <p><b>How do exchanges work?</b> Send a request from Explore or Matches. When someone accepts, schedule a session. Both of you confirm it, and online sessions get a Google Meet link.</p>
          <p><b>Is my data stored online?</b> Yes. It is stored securely in your account and is visible only as described in the <Link className="font-semibold text-royal" to="/privacy">Privacy Policy</Link>.</p>
          <p><b>Someone is bothering you?</b> Open their profile or chat and choose Report or block.</p>
          <p><b>Need help?</b> {SUPPORT_EMAIL ? <>Email <a className="font-semibold text-royal" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</> : <>See the <Link className="font-semibold text-royal" to="/contact">Contact</Link> page.</>}</p>
          <SetupCheck />
        </div>
      )}

      <Modal open={delOpen} onClose={() => !delBusy && setDelOpen(false)} title="Delete your account?">
        <div className="space-y-3">
          <p className="text-sm text-muted">This permanently deletes everything. Type <b>DELETE</b> to confirm.</p>
          <input className="input" value={delText} onChange={(e) => setDelText(e.target.value)} aria-label="Type DELETE to confirm" />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDelOpen(false)} disabled={delBusy}>Cancel</Button>
            <Button variant="danger" disabled={delText !== 'DELETE' || delBusy} onClick={doDelete}>{delBusy ? 'Deleting...' : 'Delete forever'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
