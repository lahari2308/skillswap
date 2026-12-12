import Modal from './Modal.jsx'
import Button from './Button.jsx'

/** "Are you sure?" popup. <ConfirmDialog open title text confirmLabel danger busy onConfirm onClose /> */
export default function ConfirmDialog({ open, title, text, confirmLabel = 'Yes', danger = false, busy = false, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <p className="text-sm text-muted">{text}</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>Keep it</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>{busy ? 'Please wait...' : confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  )
}
