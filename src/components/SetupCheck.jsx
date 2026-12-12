import { useState } from 'react'
import { CheckCircle2, XCircle, Video } from 'lucide-react'
import Button from './Button.jsx'
import useAuth from '../hooks/useAuth.js'
import { useApp } from '../context/AppContext.jsx'
import { runDiagnostics } from '../lib/diagnostics.js'
import { createMeetLink, isMeetConfigured } from '../lib/googleMeet.js'
import * as api from '../lib/api.js'
import { friendly } from '../lib/errors.js'

/** Tests the real Supabase project and Google Meet from inside the app (Settings > Help and support). */
export default function SetupCheck() {
  const { user } = useAuth()
  const { toast } = useApp()
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [meetBusy, setMeetBusy] = useState(false)
  const [meetResult, setMeetResult] = useState(null)

  const run = async () => { setBusy(true); setResults(null); try { setResults(await runDiagnostics(user.id)) } catch (e) { toast(friendly(e), 'error') } setBusy(false) }
  const testNotification = async () => { try { await api.sendTestNotification(); toast('Test sent. A toast and a bell count should appear within a few seconds.', 'info', 6000) } catch (e) { toast(friendly(e) + ' (Run migration_003 first.)', 'error', 6000) } }
  const testMeet = async () => {
    setMeetBusy(true); setMeetResult(null)
    try { setMeetResult({ ok: true, ...(await createMeetLink()) }) } catch (e) { setMeetResult({ ok: false, message: e.message }) }
    setMeetBusy(false)
  }
  const passed = results?.filter((r) => r.ok).length

  return (
    <div className="space-y-4 border-t pt-4">
      <div><p className="font-bold">Setup check</p><p className="text-xs text-muted">Tests your real Supabase project from this browser. Run it after setting up or updating.</p></div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} disabled={busy}>{busy ? 'Checking...' : 'Run setup check'}</Button>
        <Button variant="secondary" onClick={testNotification}>Send myself a test notification</Button>
        <Button variant="secondary" onClick={testMeet} disabled={meetBusy || !isMeetConfigured}><Video size={16} />{meetBusy ? 'Asking Google...' : 'Test Google Meet'}</Button>
      </div>
      {!isMeetConfigured && <p className="text-xs text-amber-700">Google Meet is off: VITE_GOOGLE_CLIENT_ID is not set (GUIDE.md, Part N).</p>}
      {meetResult && (meetResult.ok
        ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Google Meet works. Test room: <a className="font-semibold underline" href={meetResult.url} target="_blank" rel="noopener noreferrer">{meetResult.url}</a>.{' '}
            {meetResult.open ? 'Anyone with the link can join without being admitted.' : 'Google only allowed a normal room for this account: guests may need to ask to join.'}</p>
        : <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{meetResult.message}</p>)}
      {results && (
        <div className="space-y-1">
          <p className="text-sm font-semibold">{passed} of {results.length} checks passed</p>
          {results.map((r) => (
            <div key={r.id} className="flex items-start gap-2 text-sm">
              {r.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-red-500" />}
              <span><span className={r.ok ? '' : 'font-semibold'}>{r.label}</span>
                {!r.ok && <span className="block text-xs text-red-600">{r.detail}{r.fix ? ` Fix: ${r.fix}` : ''}</span>}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
