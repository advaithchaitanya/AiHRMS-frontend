/**
 * Purpose: Confirms and runs the restore of an archived record, and explains in place why it can't be
 * restored yet (e.g. its name is in use).
 */
import { useState } from 'react'
import { ConfirmDialog } from '../../../shared/ui/overlays/ConfirmDialog.jsx'

/**
 * @param {{ noun: string, name: string, description: string, explain: (error: object) => string|undefined,
 *           onRestore: () => Promise<void>, onClose: () => void, onReload: () => void }} props
 *   explain: the message for an error code this record can give; other errors show the server's message.
 */
export function RestoreDialog({ noun, name, description, explain, onRestore, onClose, onReload }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const alreadyRestored = error?.code === 'NOT_ARCHIVED'
  // The list no longer shows how it is, so trying again can't help.
  const gone = alreadyRestored || error?.status === 404 || ['FIELD_CLEARED', 'CATEGORY_ARCHIVED'].includes(error?.code)

  async function handleConfirm() {
    if (gone) {
      onReload()
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onRestore()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      title={`Restore ${name}?`}
      description={description}
      confirmLabel={gone ? 'Reload the list' : 'Restore'}
      loading={busy}
      error={error && (alreadyRestored ? `This ${noun} has already been restored by someone else.` : (explain(error) ?? error.message ?? `The ${noun} couldn't be restored. Try again.`))}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  )
}
