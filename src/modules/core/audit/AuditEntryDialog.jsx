/**
 * Purpose: One audit entry in full: when, who, from where, and the values before and after. A cleared field
 * lists the copy of its removed values, page by page. An AI client's entry links to its token (only the signed-in
 * administrator's own; another's is shown by name) and to the Allow AI changes switch: links only, no actions.
 * An AI client's create or update offers Revert (RevertDialog, opened by the page); its archive or restore links to
 * the archived view.
 */
import { Link } from 'react-router'
import { useSession } from '../../../auth/useSession.js'
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { DataTable } from '../../../shared/ui/data-display/DataTable.jsx'
import { PagedTable } from '../../../shared/ui/data-display/PagedTable.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { Modal } from '../../../shared/ui/overlays/Modal.jsx'
import { formatDateTime } from '../../../shared/utils/formatDate.js'
import { CORE_PATHS } from '../paths.js'
import { ACTIONS, CHANNELS, getAuditLog, linksToArchive, offersRevert, RECORD_TYPES } from './audit.api.js'
import { changeRows, keyLabel, recordName, valueLines } from './auditValues.js'
import { browserName } from './userAgent.js'

const Lines = ({ lines }) =>
  lines.length === 0 ? (
    <span className="text-ink-2 italic">None</span>
  ) : (
    lines.map((line, index) => (
      <span key={index} className="block [overflow-wrap:anywhere]">
        {line}
      </span>
    ))
  )

function Detail({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="mb-0.5 text-xs font-medium text-ink-2">{label}</dt>
      <dd className="text-[13px] text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

const linkClass = 'text-primary hover:text-primary-hover hover:underline'

const ARCHIVED_VIEWS = {
  department: { to: `${CORE_PATHS.departments}?view=archived`, label: 'Archived departments' },
  designation: { to: `${CORE_PATHS.designations}?view=archived`, label: 'Archived designations' },
  employee_field_config: { to: `${CORE_PATHS.employeeFields}?fields=archived`, label: 'Archived employee fields' },
  employee_collection_config: { to: `${CORE_PATHS.collectionFields}?fields=archived`, label: 'Archived collection fields' },
  employee_collection_category: { to: `${CORE_PATHS.collectionFields}?view=archived`, label: 'Archived collection categories' },
}

/** Where an AI client's entry leads: its token, if it is the viewer's own, and the switch that allows AI changes. */
function AiClientLinks({ entry, viewerId }) {
  if (entry.channel !== 'MCP') return null
  const own = entry.token && entry.actor?.id === viewerId
  return (
    <div className="sm:col-span-2">
      <Detail label="AI client access">
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {own && (
            <Link className={linkClass} to={`${CORE_PATHS.apiTokens}?token=${encodeURIComponent(entry.token.id)}`}>
              Open the token "{entry.token.name}"
            </Link>
          )}
          <Link className={linkClass} to={CORE_PATHS.organization}>
            Allow AI changes switch
          </Link>
          {linksToArchive(entry) && (
            <Link className={linkClass} to={ARCHIVED_VIEWS[entry.entityType].to}>
              {ARCHIVED_VIEWS[entry.entityType].label}
            </Link>
          )}
        </span>
        {entry.token && !own && <span className="mt-1 block text-xs text-ink-2">The token belongs to another administrator, so only its name is shown.</span>}
      </Detail>
    </div>
  )
}

function Changes({ entry }) {
  const rows = changeRows(entry)
  if (rows.length === 0) return null
  const before = { key: 'before', header: 'Before', className: 'min-w-32', render: (row) => <Lines lines={row.before} /> }
  return (
    <DataTable
      caption="Values"
      columns={[
        { key: 'label', header: 'Detail', className: 'min-w-32 font-medium text-ink-2', render: (row) => row.label },
        ...(entry.oldValues ? [before] : []),
        { key: 'after', header: entry.oldValues ? 'After' : 'Value', className: 'min-w-32', render: (row) => <Lines lines={row.after} /> },
      ]}
      rows={rows}
      getRowKey={(row) => row.key}
    />
  )
}

/**
 * @param {{ id: string, title: string, onClose: () => void, onRevert: (entry: object) => void }} props
 *   title: the entry's description. onRevert: opens the revert of this entry (loaded in full).
 */
export function AuditEntryDialog({ id, title, onClose, onRevert }) {
  const { user } = useSession()
  // The query pages through the values of a cleared field; every other entry is one page.
  const query = usePagedQuery(
    async (page, signal) => {
      const entry = await getAuditLog(id, page, signal)
      return { entry, items: (entry.oldValues?.values ?? []).map((item) => ({ id: item.rowId, value: item.value })), total: entry.valuesPage?.total ?? 1, pageSize: entry.valuesPage?.pageSize ?? 1 }
    },
    ['audit-entry', id],
  )
  const entry = query.data?.entry

  let content
  if (query.error) content = <ErrorState error={query.error} onRetry={query.reload} />
  else if (!entry) content = <LoadingSpinner label="Loading the entry…" />
  else {
    const changedFields = entry.newValues?.changed_fields
    content = (
      <div className="flex flex-col gap-5">
        <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <Detail label="When">{formatDateTime(entry.createdAt)}</Detail>
          <Detail label="Who">{entry.actor ? `${entry.actor.name} · ${entry.actor.code}` : 'System'}</Detail>
          <Detail label="Action">{[ACTIONS[entry.action] ?? entry.action, RECORD_TYPES[entry.entityType]].filter(Boolean).join(' · ')}</Detail>
          <Detail label="Through">{entry.token ? `${CHANNELS.MCP}, with the token "${entry.token.name}"` : (CHANNELS[entry.channel] ?? 'Not recorded')}</Detail>
          <Detail label="IP address">{entry.ipAddress ?? 'Not recorded'}</Detail>
          <Detail label="Browser or app">{entry.userAgent ? <span title={entry.userAgent}>{browserName(entry.userAgent)}</span> : 'Not recorded'}</Detail>
          <AiClientLinks entry={entry} viewerId={user?.id} />
          {changedFields?.length > 0 && (
            <div className="sm:col-span-2">
              <Detail label="Changed fields">{changedFields.map((key) => keyLabel(key, entry.names)).join(', ')}</Detail>
              {['employee', 'employee_collection_record'].includes(entry.entityType) && <p className="mt-1 text-xs text-ink-2">Personal values aren&apos;t kept in the audit log, only which fields changed.</p>}
            </div>
          )}
        </dl>
        <Changes entry={entry} />
        {entry.valuesPage && (
          <div>
            <h3 className="mb-2 text-[13px] font-semibold text-ink-body">Removed values</h3>
            <PagedTable
              caption="Removed values"
              query={query}
              columns={[
                { key: 'employee', header: 'Employee', className: 'min-w-36', render: (row) => recordName(row.id, entry.names) ?? row.id },
                { key: 'value', header: 'Value', className: 'min-w-40', render: (row) => <Lines lines={valueLines(row.value, entry.names)} /> },
              ]}
              noun={['value', 'values']}
              empty={<EmptyState title="No values" description="Nothing was stored in this field." />}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <Modal title={title} onClose={onClose} className="sm:max-w-3xl [&>h2]:[overflow-wrap:anywhere]">
      <div className="my-4 max-h-[68vh] overflow-auto">{content}</div>
      <div className="flex justify-end gap-2">
        {entry && offersRevert(entry) && <Button onClick={() => onRevert(entry)}>Revert this change…</Button>}
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  )
}
