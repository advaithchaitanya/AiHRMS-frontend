/**
 * Purpose: The revert of one AI client's change. It asks the server first what the revert would do and shows that,
 * then reverts only when the administrator confirms, with the version the preview returned. The server decides
 * whether the change may be reverted; a refusal is shown with its reason.
 */
import { useState } from 'react'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { DataTable } from '../../../shared/ui/data-display/DataTable.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { FormAlert } from '../../../shared/ui/feedback/FormAlert.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { Modal } from '../../../shared/ui/overlays/Modal.jsx'
import { previewRevert, RECORD_TYPES, revertAuditLog } from './audit.api.js'
import { changeRows } from './auditValues.js'

const Lines = ({ lines }) =>
  lines.length === 0 ? <span className="text-ink-2 italic">None</span> : lines.map((line, index) => <span key={index} className="block [overflow-wrap:anywhere]">{line}</span>)

function Plan({ entry, plan }) {
  const type = (RECORD_TYPES[entry.entityType] ?? 'record').toLowerCase()
  if (plan.revert.action === 'ARCHIVE') {
    return <p className="text-[13px] text-ink-body">The {type} the AI client created will be archived. It can be restored later from the archived view.</p>
  }
  const side = (pick) => Object.fromEntries(plan.revert.changes.map((change) => [change.key, change[pick]]))
  const rows = changeRows({ oldValues: side('from'), newValues: side('to'), names: entry.names })
  return (
    <>
      <p className="mb-3 text-[13px] text-ink-body">The values the AI client changed go back to what they were. Options it added stay, but inactive.</p>
      <DataTable
        caption="What changes back"
        columns={[
          { key: 'label', header: 'Detail', className: 'min-w-32 font-medium text-ink-2', render: (row) => row.label },
          { key: 'now', header: 'Now', className: 'min-w-32', render: (row) => <Lines lines={row.before} /> },
          { key: 'after', header: 'After the revert', className: 'min-w-32', render: (row) => <Lines lines={row.after} /> },
        ]}
        rows={rows}
        getRowKey={(row) => row.key}
      />
      {plan.effects?.affectedCount > 0 && (
        <p className="mt-2 text-xs text-ink-2">
          {plan.effects.affectedCount === 1 ? '1 record holds' : `${plan.effects.affectedCount} records hold`} a value of this field. The values stay as they are.
        </p>
      )}
    </>
  )
}

/** @param {{ entry: object, onClose: () => void, onReverted: () => void }} props  entry: the audit entry in full (with names) */
export function RevertDialog({ entry, onClose, onReverted }) {
  const query = useApiQuery((signal) => previewRevert(entry.id, signal), ['audit-revert', entry.id])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const plan = query.data

  async function handleConfirm() {
    setBusy(true)
    setError(null)
    try {
      await revertAuditLog(entry.id, plan.version)
      onReverted()
    } catch (failure) {
      setError(failure.message || "The change couldn't be reverted. Try again.")
      setBusy(false)
      if (failure.status === 409) query.reload()
    }
  }

  let content
  if (query.error) content = <ErrorState error={query.error} onRetry={query.reload} />
  else if (!plan) content = <LoadingSpinner label="Checking what the revert would do…" />
  else
    content = (
      <div className="flex flex-col gap-3">
        {!plan.allowed && (
          <FormAlert>
            This change can&apos;t be reverted. {plan.blockers.map((blocker) => blocker.message).join(' ')}
          </FormAlert>
        )}
        {plan.allowed && <Plan entry={entry} plan={plan} />}
      </div>
    )

  return (
    <Modal title={`Revert: ${entry.description}`} onClose={onClose} className="sm:max-w-2xl [&>h2]:[overflow-wrap:anywhere]">
      <div className="my-4 max-h-[60vh] overflow-auto">
        <FormAlert>{error}</FormAlert>
        {content}
        {plan?.allowed && <p className="mt-3 text-xs text-ink-2">The revert gets its own entry in the audit log, done by you. This entry stays as it is.</p>}
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" loading={busy} disabled={!plan?.allowed || query.loading} onClick={handleConfirm}>
          Revert change
        </Button>
      </div>
    </Modal>
  )
}
