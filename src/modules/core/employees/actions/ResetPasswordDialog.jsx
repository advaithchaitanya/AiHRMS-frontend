/**
 * Purpose: Resets an employee's password after a confirmation and shows the temporary password once. It
 * lives only in this component's state and is gone when the dialog closes; it is never stored or logged.
 */
import { useState } from 'react'
import { ConfirmDialog } from '../../../../shared/ui/overlays/ConfirmDialog.jsx'
import { SecretDialog } from '../../../../shared/ui/overlays/SecretDialog.jsx'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'
import { resetEmployeePassword } from '../employees.api.js'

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

  if (password) {
    return (
      <SecretDialog
        title="Temporary password"
        description={`Give it to ${name} securely. They sign in with it and must then choose their own.`}
        secret={password}
        note="If it is lost, reset the password once more."
        onClose={onClose}
      />
    )
  }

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
