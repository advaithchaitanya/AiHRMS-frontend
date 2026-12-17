/**
 * Purpose: Confirms archiving a record from which nothing has to be moved (a field or a collection
 * category). Asks the server first what it affects and says so.
 */
import { useState } from 'react'
import { isStale } from '../../../shared/api/apiError.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { ConfirmDialog } from '../../../shared/ui/overlays/ConfirmDialog.jsx'

/**
 * @param {{ noun: string, name: string, loadPreview: (signal: AbortSignal) => Promise<{ alreadyArchived: boolean }>,
 *           describe: (preview: object) => string[], onArchive: () => Promise<void>, onClose: () => void, onReload: () => void }} props
 *   describe: what will happen, one sentence per line.
 */
export function ArchiveDialog({ noun, name, loadPreview, describe, onArchive, onClose, onReload }) {
  const preview = useApiQuery(loadPreview, [noun, name])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const alreadyArchived = preview.data?.alreadyArchived || error?.code === 'ALREADY_ARCHIVED'
  const failed = error ?? preview.error
  const stale = alreadyArchived || isStale(failed) // the list no longer shows how it is

  async function handleConfirm() {
    if (stale) {
      onReload()
      return
    }
    if (preview.error) {
      preview.reload()
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onArchive()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  let confirmLabel = `Archive ${noun}`
  if (stale) confirmLabel = 'Reload the list'
  else if (preview.error) confirmLabel = 'Try again'

  return (
    <ConfirmDialog
      title={`Archive ${name}?`}
      confirmLabel={confirmLabel}
      loading={busy}
      confirmDisabled={preview.loading}
      error={alreadyArchived ? `This ${noun} has already been archived by someone else.` : failed && (failed.message || `The ${noun} couldn't be archived. Try again.`)}
      onConfirm={handleConfirm}
      onCancel={onClose}
    >
      {!failed && !alreadyArchived && (
        <div role="status" className="mt-3 space-y-2 text-[13px] text-ink-body">
          {preview.data ? describe(preview.data).map((text) => <p key={text}>{text}</p>) : <p>Checking what it affects…</p>}
        </div>
      )}
    </ConfirmDialog>
  )
}
