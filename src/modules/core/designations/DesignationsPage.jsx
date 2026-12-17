/**
 * Purpose: Designations setup page (V4.1): the active and archived designations (?view=archived),
 * server-side search, add/edit, archive and restore, and the setup-task footer. Shows genuine loading,
 * empty, error and not-connected states.
 */
import { Archive, ArchiveRestore, BriefcaseBusiness, Pencil, Plus, Table2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { useDebounce } from '../../../shared/hooks/useDebounce.js'
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../shared/ui/buttons/IconButton.jsx'
import { PagedTable } from '../../../shared/ui/data-display/PagedTable.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { SearchInput } from '../../../shared/ui/inputs/SearchInput.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { ViewSwitch } from '../../../shared/ui/navigation/ViewSwitch.jsx'
import { actionsColumn, archivedColumn, nameColumn } from '../components/recordColumns.jsx'
import { CORE_PATHS } from '../paths.js'
import { SetupTaskFooter } from '../setup/components/SetupTaskFooter.jsx'
import { DesignationArchiveDrawer, DesignationRestoreDialog } from './DesignationArchive.jsx'
import { DesignationForm } from './DesignationForm.jsx'
import { DESIGNATIONS_AVAILABLE, listArchivedDesignations, listDesignations } from './designations.api.js'

const VIEWS = [
  { value: 'active', label: 'Active', icon: Table2 },
  { value: 'archived', label: 'Archived', icon: Archive },
]

const departmentColumn = { key: 'department', header: 'Department', render: (row) => row.department?.name ?? <span className="text-ink-2">Any department</span> }

function DesignationsTable({ archived, search, version, onEdit, onArchive, onRestore }) {
  const query = usePagedQuery(
    (page, signal) => (archived ? listArchivedDesignations : listDesignations)({ search, page }, signal),
    ['designations', archived, search],
    version,
  )

  const columns = archived
    ? [
        nameColumn('Designation'),
        departmentColumn,
        archivedColumn,
        actionsColumn((row) => (
          <Button size="sm" icon={ArchiveRestore} aria-label={`Restore ${row.name}`} onClick={() => onRestore(row)}>
            Restore
          </Button>
        )),
      ]
    : [
        nameColumn('Designation'),
        departmentColumn,
        actionsColumn((row) => (
          <>
            <IconButton icon={Pencil} size={16} label={`Edit ${row.name}`} onClick={() => onEdit(row)} />
            <IconButton icon={Archive} size={16} label={`Archive ${row.name}`} onClick={() => onArchive(row)} />
          </>
        )),
      ]

  let empty = <EmptyState icon={BriefcaseBusiness} title="No designations yet" description="Add the job titles used in your organization." />
  if (search) empty = <EmptyState title="No matching designations" description="Try a different name or description." />
  else if (archived) empty = <EmptyState icon={Archive} title="No archived designations" description="Designations you archive appear here and can be restored." />

  return (
    <PagedTable
      caption={archived ? 'Archived designations' : 'Designations'}
      query={query}
      columns={columns}
      noun={archived ? ['archived designation', 'archived designations'] : ['designation', 'designations']}
      empty={empty}
    />
  )
}

export function DesignationsPage() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'archived' ? 'archived' : 'active'
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [version, setVersion] = useState(0)
  // null: closed; { type: 'form' | 'archive' | 'restore', designation: object | null (adding) }
  const [dialog, setDialog] = useState(null)
  const open = (type, designation = null) => setDialog({ type, designation })
  const close = () => setDialog(null)

  /** Closes the dialog and loads the list again. */
  function finish(message) {
    close()
    setVersion((current) => current + 1)
    if (message) toast.show(message)
  }

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Designations' }]}
        title="Designations"
        description="Define the job titles available in your organization."
      />

      <div className="mt-6 mb-3.5 flex flex-wrap items-center gap-3">
        <SearchInput className="max-w-[340px] flex-1 basis-60" label="Search designations" maxLength={100} value={search} onChange={setSearch} disabled={!DESIGNATIONS_AVAILABLE} />
        <ViewSwitch label="View" views={VIEWS} value={view} onChange={(next) => setParams(next === 'archived' ? { view: next } : {}, { replace: true })} />
        <span className="hidden flex-1 sm:block" />
        <Button variant="primary" icon={Plus} onClick={() => open('form')} disabled={!DESIGNATIONS_AVAILABLE} title={DESIGNATIONS_AVAILABLE ? undefined : "Designations can't be added until the backend provides them."}>
          Add designation
        </Button>
      </div>

      {/* key: each view starts clean, so rows never show with the other view's actions. */}
      <DesignationsTable
        key={view}
        archived={view === 'archived'}
        search={debouncedSearch}
        version={version}
        onEdit={(row) => open('form', row)}
        onArchive={(row) => open('archive', row)}
        onRestore={(row) => open('restore', row)}
      />

      <SetupTaskFooter taskKey="designations" />

      {dialog?.type === 'form' && (
        <DesignationForm designation={dialog.designation} onClose={close} onReload={() => finish()} onSaved={(saved, editing) => finish(editing ? `${saved.name} updated.` : `${saved.name} created.`)} />
      )}
      {dialog?.type === 'archive' && (
        <DesignationArchiveDrawer designation={dialog.designation} onClose={close} onReload={() => finish()} onArchived={() => finish(`${dialog.designation.name} archived.`)} />
      )}
      {dialog?.type === 'restore' && (
        <DesignationRestoreDialog designation={dialog.designation} onClose={close} onReload={() => finish()} onRestored={() => finish(`${dialog.designation.name} restored.`)} />
      )}
    </>
  )
}
