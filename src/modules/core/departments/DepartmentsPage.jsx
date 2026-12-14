/**
 * Purpose: Departments setup page (V4.1): server-side search, the department table (name and
 * description, parent, head), add/edit drawers and the setup-task footer. Shows genuine loading,
 * empty, error and not-connected states.
 */
import { Network, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { useDebounce } from '../../../shared/hooks/useDebounce.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../shared/ui/buttons/IconButton.jsx'
import { DataTable } from '../../../shared/ui/data-display/DataTable.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { SearchInput } from '../../../shared/ui/inputs/SearchInput.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { formatPersonName } from '../../../shared/utils/getInitials.js'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { CORE_PATHS } from '../paths.js'
import { SetupTaskFooter } from '../setup/components/SetupTaskFooter.jsx'
import { DepartmentForm } from './DepartmentForm.jsx'
import { DEPARTMENTS_AVAILABLE, listDepartments } from './departments.api.js'

export function DepartmentsPage() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const query = useApiQuery((signal) => listDepartments({ search: debouncedSearch }, signal), ['departments', debouncedSearch])
  // undefined: closed, null: adding, object: editing
  const [editing, setEditing] = useState(undefined)

  const columns = [
    {
      key: 'name',
      header: 'Department',
      className: 'font-medium text-ink',
      render: (row) => (
        <>
          <span className="[overflow-wrap:anywhere]">{row.name}</span>
          {row.description && <span className="block text-xs font-normal text-ink-2 [overflow-wrap:anywhere]">{row.description}</span>}
        </>
      ),
    },
    { key: 'parent', header: 'Parent department', render: (row) => row.parent?.name ?? '—' },
    {
      key: 'head',
      header: 'Department head',
      render: (row) => (row.head ? formatPersonName(row.head) : <span className="text-ink-2">Not assigned</span>),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      headerClassName: 'w-11',
      className: 'w-11 text-right',
      render: (row) => <IconButton icon={Pencil} size={16} label={`Edit ${row.name}`} onClick={() => setEditing(row)} />,
    },
  ]

  function handleSaved(department, wasEditing) {
    setEditing(undefined)
    toast.show(wasEditing ? `${department.name} updated.` : `${department.name} created.`)
    query.reload()
  }

  let body
  if (query.loading && !query.data) body = <LoadingSpinner label="Loading departments…" />
  else if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else
    body = (
      <DataTable
        caption="Departments"
        columns={columns}
        rows={query.data.items}
        getRowKey={(row) => row.id}
        busy={query.loading}
        empty={
          debouncedSearch ? (
            <EmptyState title="No matching departments" description="Try a different name or description." />
          ) : (
            <EmptyState icon={Network} title="No departments yet" description="Add your first department to start shaping your organization." />
          )
        }
      />
    )

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Departments' }]}
        title="Departments"
        description="Manage your organization's departments and hierarchy."
      />

      <div className="mt-6 mb-3.5 flex flex-wrap items-center gap-3">
        <SearchInput className="max-w-[340px] flex-1 basis-60" label="Search departments" value={search} onChange={setSearch} disabled={!DEPARTMENTS_AVAILABLE} />
        <span className="hidden flex-1 sm:block" />
        <Button variant="primary" icon={Plus} onClick={() => setEditing(null)} disabled={!DEPARTMENTS_AVAILABLE} title={DEPARTMENTS_AVAILABLE ? undefined : "Departments can't be added until the backend provides them."}>
          Add department
        </Button>
      </div>

      {body}

      {query.data && (
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-ink-2">
          <span>
            {query.data.total} {query.data.total === 1 ? 'department' : 'departments'}
          </span>
          <span>Department heads can be assigned once employees exist.</span>
        </div>
      )}

      <SetupTaskFooter taskKey="departments" />

      {editing !== undefined && <DepartmentForm department={editing} onClose={() => setEditing(undefined)} onSaved={handleSaved} />}
    </>
  )
}
