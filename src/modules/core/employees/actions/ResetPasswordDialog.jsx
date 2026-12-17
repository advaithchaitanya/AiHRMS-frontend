/**
 * Purpose: Resets an employee's password after a confirmation and shows the temporary password once. It
 * lives only in this component's state and is gone when the dialog closes; it is never stored or logged.
 */
import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { ConfirmDialog } from '../../../../shared/ui/overlays/ConfirmDialog.jsx'
import { Modal } from '../../../../shared/ui/overlays/Modal.jsx'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'
import { resetEmployeePassword } from '../employees.api.js'

function TemporaryPassword({ name, password, onClose }) {
  const [copied, setCopied] = useState(null) // null, true, or false when the browser refused

  async function copy() {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  // Only the button closes it: Escape or a click outside could lose the password.
  return (
    <Modal title="Temporary password" description={`Give it to ${name} securely. They sign in with it and must then choose their own.`} closeOnBackdrop={false}>
      <div className="mt-4 flex items-center gap-2 rounded-md border border-line bg-canvas p-3">
        <code className="min-w-0 flex-1 text-base font-semibold text-ink select-all [overflow-wrap:anywhere]">{password}</code>
        <Button size="sm" icon={copied ? Check : Copy} onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <p role="status" className="mt-3 text-[13px] text-ink-body">
        {copied === false ? "It couldn't be copied. Select it and copy it yourself." : "It won't be shown again. If it is lost, reset the password once more."}
      </p>
      <div className="mt-6 flex justify-end">
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  )
}

/** @param {{ profile: object, onClose: () => void }} props */
export function ResetPasswordDialog({ profile, onClose }) {
  const [password, setPassword] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const name = formatPersonName(profile)

  async function handleConfirm() {
    setBusy(true)
    setError(null)
    try {
      setPassword(await resetEmployeePassword(profile.id))
    } catch (failure) {
      // Without an answer it may have worked; resetting again gives a new password either way.
      setError(failure?.status === 0 ? `${failure.message} The password may already be reset, so reset it again to get a new one.` : failure?.message || "The password couldn't be reset. Try again.")
    }
    setBusy(false)
  }

  if (password) return <TemporaryPassword name={name} password={password} onClose={onClose} />

  return (
    <ConfirmDialog title={`Reset the password of ${name}?`} confirmLabel="Reset password" tone="danger" loading={busy} error={error} onConfirm={handleConfirm} onCancel={onClose}>
      <ul className="mt-3 list-disc space-y-1 pl-4 text-[13px] text-ink-body">
        <li>Their current password stops working.</li>
        <li>They are signed out everywhere, and their API tokens are revoked for good.</li>
        <li>You get a temporary password to give them.</li>
      </ul>
    </ConfirmDialog>
  )
}
