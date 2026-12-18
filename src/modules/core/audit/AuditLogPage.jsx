/**
 * Purpose: The audit log, read only: who did what and when, newest first, with filters by action, record
 * type, person, channel, token and days, and a switch that hides what AI clients only read. An entry opens with its full details;
 * an AI client's change can be reverted from there.
 */
import { ScrollText, X } from 'lucide-react'
import { useState } from 'react'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { EmployeePicker } from '../../../shared/domain/employee/components/EmployeePicker.jsx'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { PagedTable } from '../../../shared/ui/data-display/PagedTable.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../shared/ui/inputs/Select.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { formatDateTime } from '../../../shared/utils/formatDate.js'
import { CORE_PATHS } from '../paths.js'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { ACTIONS, CHANNELS, listAuditLogs, listAuditTokens, RECORD_TYPES } from './audit.api.js'
import { AuditEntryDialog } from './AuditEntryDialog.jsx'
import { RevertDialog } from './RevertDialog.jsx'

const NO_FILTERS = { action: '', entityType: '', channel: '', tokenId: '', changesOnly: false, person: null, from: '', to: '' }
const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }))

export function AuditLogPage() {
  const [filters, setFilters] = useState(NO_FILTERS)
  const toast = useToast()
  const [opened, setOpened] = useState(null)
  const [reverting, setReverting] = useState(null) // the entry in full
  const { person, from, to, ...rest } = filters
  const reversed = Boolean(from && to && from > to)
  const active = reversed ? { ...rest, actorId: person?.id } : { ...rest, actorId: person?.id, from, to }
  const tokens = useApiQuery((signal) => listAuditTokens(signal), ['audit-tokens'])
  const query = usePagedQuery((page, signal) => listAuditLogs(active, page, signal), ['audit-log', JSON.stringify(active)])
  const filtered = Object.values(filters).some(Boolean)

  const set = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const control = (key) => ({ value: filters[key], onChange: (event) => set(key, event.target.value), className: 'min-w-0' })

  const columns = [
    { key: 'when', header: 'When', className: 'whitespace-nowrap text-ink-2', render: (row) => formatDateTime(row.createdAt) },
    {
      key: 'what',
      header: 'What',
      className: 'min-w-64',
      render: (row) => (
        <button type="button" className="text-left font-medium text-ink [overflow-wrap:anywhere] hover:text-primary-hover hover:underline" onClick={() => setOpened(row)}>
          {row.description}
        </button>
      ),
    },
    {
      key: 'who',
      header: 'Who',
      className: 'min-w-36',
      render: (row) =>
        row.actor ? (
          <>
            <span className="[overflow-wrap:anywhere]">{row.actor.name}</span>
            <span className="block text-xs text-ink-2">{row.actor.code}</span>
          </>
        ) : (
          'System'
        ),
    },
    {
      key: 'through',
      header: 'Through',
      className: 'min-w-28',
      render: (row) => (
        <>
          {CHANNELS[row.channel] ?? <span className="text-ink-2">Not recorded</span>}
          {row.token?.name && <span className="block text-xs text-ink-2 [overflow-wrap:anywhere]">{row.token.name}</span>}
        </>
      ),
    },
  ]

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Audit log' }]}
        title="Audit log"
        description="Who did what in your organization, newest first. Entries can't be changed or deleted."
      />

      <section aria-label="Filters" className="mt-6 mb-4 rounded-[10px] border border-line bg-surface p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Select label="Action" emptyLabel="All actions" options={toOptions(ACTIONS)} {...control('action')} />
          <Select label="Record type" emptyLabel="All types" options={toOptions(RECORD_TYPES)} {...control('entityType')} />
          <Select label="Through" emptyLabel="Portal and AI clients" options={toOptions(CHANNELS)} {...control('channel')} />
          <Select
            label="Token"
            emptyLabel={tokens.error ? 'Tokens could not be loaded' : 'All tokens'}
            options={(tokens.data ?? []).map((token) => ({ value: token.id, label: token.name }))}
            {...control('tokenId')}
          />
          <Input label="From" type="date" max="9999-12-31" {...control('from')} />
          <Input label="To" type="date" max="9999-12-31" error={reversed ? 'Choose a day on or after the first one.' : undefined} {...control('to')} />
          <div className="[&>*]:mb-0!">
            <EmployeePicker label="Done by" value={person} onChange={(next) => set('person', next)} />
          </div>
        </div>
        <label className="mt-3 flex w-fit items-center gap-2 text-[13px] text-ink-body">
          <input type="checkbox" className="size-4 accent-primary" checked={filters.changesOnly} onChange={(event) => set('changesOnly', event.target.checked)} />
          Changes only (hide what AI clients only read)
        </label>
        {filtered && (
          <Button variant="link" size="sm" icon={X} className="mt-2" onClick={() => setFilters(NO_FILTERS)}>
            Clear filters
          </Button>
        )}
      </section>

      <PagedTable
        caption="Audit log"
        query={query}
        columns={columns}
        noun={['entry', 'entries']}
        empty={<EmptyState icon={ScrollText} title={filtered ? 'No matching entries' : 'No entries yet'} description={filtered ? 'Try fewer or other filters.' : 'Changes and sign-ins appear here.'} />}
      />

      {opened && (
        <AuditEntryDialog
          id={opened.id}
          title={opened.description}
          onClose={() => setOpened(null)}
          onRevert={(entry) => {
            setOpened(null)
            setReverting(entry)
          }}
        />
      )}
      {reverting && (
        <RevertDialog
          entry={reverting}
          onClose={() => setReverting(null)}
          onReverted={() => {
            setReverting(null)
            query.reload()
            toast.show('Change reverted.')
          }}
        />
      )}
    </>
  )
}
