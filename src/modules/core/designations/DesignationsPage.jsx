/**
 * Purpose: Designations setup page (V4.1): server-side search, the designation table (name and
 * description, associated department), add/edit drawers and the setup-task footer. Shows genuine
 * loading, empty, error and not-connected states.
 */
import { BriefcaseBusiness, Pencil, Plus } from 'lucide-react'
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
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { CORE_PATHS } from '../paths.js'
import { SetupTaskFooter } from '../setup/components/SetupTaskFooter.jsx'
import { DesignationForm } from './DesignationForm.jsx'
import { DESIGNATIONS_AVAILABLE, listDesignations } from './designations.api.js'

export function DesignationsPage() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const query = useApiQuery((signal) => listDesignations({ search: debouncedSearch }, signal), ['designations', debouncedSearch])
  const [editing, setEditing] = useState(undefined)

  const columns = [
    {
      key: 'name',
      header: 'Designation',
      className: 'font-medium text-ink',
      render: (row) => (
        <>
          <span className="[overflow-wrap:anywhere]">{row.name}</span>
          {row.description && <span className="block text-xs font-normal text-ink-2 [overflow-wrap:anywhere]">{row.description}</span>}
        </>
      ),
    },
    { key: 'department', header: 'Department', render: (row) => row.department?.name ?? <span className="text-ink-2">Unassigned</span> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      headerClassName: 'w-11',
      className: 'w-11 text-right',
      render: (row) => <IconButton icon={Pencil} size={16} label={`Edit ${row.name}`} onClick={() => setEditing(row)} />,
    },
  ]

  function handleSaved(designation, wasEditing) {
    setEditing(undefined)
    toast.show(wasEditing ? `${designation.name} updated.` : `${designation.name} created.`)
    query.reload()
  }

  let body
  if (query.loading && !query.data) body = <LoadingSpinner label="Loading designations…" />
  else if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else
    body = (
      <DataTable
        caption="Designations"
        columns={columns}
        rows={query.data.items}
        getRowKey={(row) => row.id}
        busy={query.loading}
        empty={
          debouncedSearch ? (
            <EmptyState title="No matching designations" description="Try a different name or description." />
          ) : (
            <EmptyState icon={BriefcaseBusiness} title="No designations yet" description="Add the job titles used in your organization." />
          )
        }
      />
    )

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Designations' }]}
        title="Designations"
        description="Define the job titles available in your organization."
      />

      <div className="mt-6 mb-3.5 flex flex-wrap items-center gap-3">
        <SearchInput className="max-w-[340px] flex-1 basis-60" label="Search designations" value={search} onChange={setSearch} disabled={!DESIGNATIONS_AVAILABLE} />
        <span className="hidden flex-1 sm:block" />
        <Button variant="primary" icon={Plus} onClick={() => setEditing(null)} disabled={!DESIGNATIONS_AVAILABLE} title={DESIGNATIONS_AVAILABLE ? undefined : "Designations can't be added until the backend provides them."}>
          Add designation
        </Button>
      </div>

      {body}

      {query.data && (
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-ink-2">
          <span>
            {query.data.total} {query.data.total === 1 ? 'designation' : 'designations'}
          </span>
          <span>Department association is optional.</span>
        </div>
      )}

      <SetupTaskFooter taskKey="designations" />

      {editing !== undefined && <DesignationForm designation={editing} onClose={() => setEditing(undefined)} onSaved={handleSaved} />}
    </>
  )
}
