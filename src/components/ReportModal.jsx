import { useState } from 'react'
import { Flag } from 'lucide-react'
import Modal from './Modal.jsx'
import Button from './Button.jsx'
import { useApp } from '../context/AppContext.jsx'

const REASONS = [
  ['harassment', 'Harassment or bullying'], ['spam', 'Spam or advertising'], ['fake', 'Fake or misleading profile'],
  ['inappropriate', 'Inappropriate content'], ['unsafe_meeting', 'Unsafe in-person meeting request'], ['other', 'Something else'],
]

/** Report and/or block one student. Opened from profiles and chats. */
export function ReportModal({ user, open, onClose }) {
  const { reportPerson, blockPerson, blockedIds } = useApp()
  const [reason, setReason] = useState('harassment')
  const [details, setDetails] = useState('')
  const [alsoBlock, setAlsoBlock] = useState(true)
  const [busy, setBusy] = useState(false)
  if (!user) return null
  const already = blockedIds.includes(user.id)

  const send = async () => {
    setBusy(true)
    const ok = await reportPerson({ targetId: user.id, reason, details, alsoBlock: alsoBlock && !already })
    setBusy(false)
    if (ok) { setDetails(''); onClose() }
  }
  const blockOnly = async () => { setBusy(true); const ok = await blockPerson(user.id); setBusy(false); if (ok) onClose() }

  return (
    <Modal open={open} onClose={onClose} title={`Report or block ${user.name}`}>
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="rr">What happened?</label>
          <select id="rr" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="rd">Details (optional)</label>
          <textarea id="rd" className="input" rows={3} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Tell us what happened. Only the SkillSwap team can read this." />
        </div>
        {!already && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={alsoBlock} onChange={(e) => setAlsoBlock(e.target.checked)} />Also block this person (they will not be told)</label>}
        <Button className="w-full" onClick={send} disabled={busy}>Send report</Button>
        {!already && <Button variant="danger" className="w-full" onClick={blockOnly} disabled={busy}>Just block, no report</Button>}
        <p className="text-xs text-muted">Blocking stops requests, messages and sessions both ways, ends your exchange, and cancels sessions you had planned together. You can unblock later in Settings &gt; Privacy and safety. In an emergency, contact local emergency services.</p>
      </div>
    </Modal>
  )
}

/** Small "Report or block" button that opens the popup. */
export default function ReportButton({ user, className = '' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-red-600 ${className}`}><Flag size={13} />Report or block</button>
      <ReportModal user={user} open={open} onClose={() => setOpen(false)} />
    </>
  )
}
