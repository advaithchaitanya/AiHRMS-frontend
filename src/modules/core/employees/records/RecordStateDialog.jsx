/**
 * Purpose: Confirms archiving or restoring one collection record. When the record changed meanwhile, it
 * offers to load the records again.
 */
import { useState } from 'react'
import { ConfirmDialog } from '../../../../shared/ui/overlays/ConfirmDialog.jsx'
import { archiveRecord, restoreRecord } from './records.api.js'

const ACTIONS = {
  archive: { run: archiveRecord, title: 'Archive this record?', confirm: 'Archive record', effect: 'It is hidden from the profile, but kept. You can restore it from the archived records.' },
  restore: { run: restoreRecord, title: 'Restore this record?', confirm: 'Restore record', effect: 'It appears on the profile again, with the values it had.' },
}

/**
 * @param {{ action: 'archive'|'restore', employeeId: string, section: object, record: object, number: number,
 *           onClose: () => void, onReload: () => void, onDone: () => void }} props
 *   number: the record's number in the list, to tell which one it is.
 */
export function RecordStateDialog({ action, employeeId, section, record, number, onClose, onReload, onDone }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const { run, title, confirm, effect } = ACTIONS[action]
  const stale = error?.status === 404 || error?.status === 409

  async function handleConfirm() {
    if (stale) {
      onReload()
      return
    }
    setBusy(true)
    setError(null)
    try {
      await run({ employeeId, categoryId: section.categoryId }, record)
      onDone()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      title={title}
      description={`${section.title}, record ${number}. ${effect}`}
      confirmLabel={stale ? 'Reload the records' : confirm}
      loading={busy}
      error={error && (error.message || `The record couldn't be ${action}d. Try again.`)}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  )
}
