/**
 * Purpose: Employee directory (V4.1, full width, no Setup sidebar): debounced server-side search by
 * name or code, the default columns (name with avatar and code, department, designation) linking to
 * each profile, pagination, and the Add employee action (enabled once the backend supports it and the
 * tenant has completed setup). Cells stay on one line and the table scrolls sideways, as in V4.1.
 * Shows genuine loading, empty, error and not-connected states.
 */
import { ChevronLeft, ChevronRight, Columns3, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { useSession } from '../../../auth/useSession.js'
import { useDebounce } from '../../../shared/hooks/useDebounce.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../shared/ui/buttons/IconButton.jsx'
import { Avatar } from '../../../shared/ui/data-display/Avatar.jsx'
import { DataTable } from '../../../shared/ui/data-display/DataTable.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { SearchInput } from '../../../shared/ui/inputs/SearchInput.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { formatPersonName, getInitials } from '../../../shared/utils/getInitials.js'
import { employeeProfilePath } from '../paths.js'
import { getSetupStatus } from '../setup/setup.api.js'
import { AddEmployeeDrawer } from './creation/AddEmployeeDrawer.jsx'
import { DIRECTORY_AVAILABLE, EMPLOYEE_CREATION_AVAILABLE, searchEmployees } from './employees.api.js'

const columns = [
  {
    key: 'name',
    header: 'Employee',
    className: 'py-[15px] whitespace-nowrap',
    render: (row) => (
      <Link to={employeeProfilePath(row.id)} className="group flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-primary">
        <Avatar initials={getInitials(row.firstName, row.lastName)} photoUrl={row.photoUrl} />
        <span className="min-w-0">
          <strong className="block font-semibold text-ink group-hover:text-primary-hover group-hover:underline">{formatPersonName(row)}</strong>
          <span className="block text-xs text-ink-2">{row.code}</span>
        </span>
      </Link>
    ),
  },
  { key: 'department', header: 'Department', className: 'whitespace-nowrap', render: (row) => row.department ?? <span className="text-ink-2">Not assigned</span> },
  { key: 'designation', header: 'Designation', className: 'whitespace-nowrap', render: (row) => row.designation ?? <span className="text-ink-2">Not assigned</span> },
]

/** Why Add employee is disabled, or null when it can be used. */
function addBlockedReason(setup) {
  if (!EMPLOYEE_CREATION_AVAILABLE) return "Adding employees isn't available until the backend provides it."
  if (setup.loading && !setup.data) return 'Checking organization setup…'
  if (setup.error) return "Organization setup couldn't be checked, so employees can't be added right now."
  if (!setup.data?.completed) return 'Finish organization setup before adding employees.'
  return null
}

export function EmployeesPage() {
  const { tenant } = useSession()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const debouncedSearch = useDebounce(search.trim())
  const query = useApiQuery((signal) => searchEmployees({ search: debouncedSearch, page }, signal), ['employees', tenant?.id, debouncedSearch, page])
  const setup = useApiQuery((signal) => getSetupStatus(signal), ['setup', tenant?.id])
  const blockedReason = addBlockedReason(setup)

  const data = query.data
  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  function handleSearch(text) {
    setSearch(text)
    setPage(1)
  }

  function handleCreated(employee) {
    setAdding(false)
    toast.show(`${formatPersonName(employee)} added.`)
    query.reload()
  }

  // A page can become out of range after records change; step back to the last real page.
  if (data && page > pageCount) setPage(pageCount)

  let body
  if (query.loading && !data) body = <LoadingSpinner label="Loading employees…" />
  else if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else
    body = (
      <>
        <p className="mt-[18px] mb-[11px] text-xs text-ink-2" role="status">
          {data.total} {data.total === 1 ? 'employee' : 'employees'}
          {debouncedSearch && ' match your search'}
        </p>
        <DataTable
          caption="Employees"
          columns={columns}
          rows={data.items}
          getRowKey={(row) => row.id}
          busy={query.loading}
          empty={
            debouncedSearch ? (
              <EmptyState icon={Users} title="No employees match your search" description="Check the spelling or search by employee code." />
            ) : (
              <EmptyState icon={Users} title="No employees yet" description="Employees appear here once they are added to your organization." />
            )
          }
        />
        {pageCount > 1 && (
          <nav aria-label="Pagination" className="flex items-center justify-end gap-2 py-[13px] text-xs text-ink-2">
            <IconButton icon={ChevronLeft} label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} />
            <span>
              Page {page} of {pageCount}
            </span>
            <IconButton icon={ChevronRight} label="Next page" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} />
          </nav>
        )}
      </>
    )

  return (
    <>
      <div className="mb-[25px] flex flex-wrap items-start justify-between gap-3">
        <PageHeader breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Employees' }]} title="Employee directory" description="Find the right people in your organization." />
        <div className="flex max-w-xs flex-col items-start gap-1.5 sm:items-end">
          <Button variant="primary" icon={Plus} disabled={Boolean(blockedReason)} aria-describedby={blockedReason ? 'add-employee-reason' : undefined} onClick={() => setAdding(true)}>
            Add employee
          </Button>
          {blockedReason && (
            <p id="add-employee-reason" className="text-xs text-ink-2 sm:text-right">
              {blockedReason}
            </p>
          )}
        </div>
      </div>
      <section aria-label="Directory" className="rounded-[10px] border border-line bg-surface p-3 sm:p-[22px]">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            className="max-w-[560px] flex-1 basis-full rounded-lg sm:basis-72"
            label="Search employee name or code"
            value={search}
            onChange={handleSearch}
            disabled={!DIRECTORY_AVAILABLE}
          />
          <Button icon={Columns3} disabled title="Column customization isn't available in this version.">
            Columns
          </Button>
        </div>
        {body}
      </section>

      {adding && <AddEmployeeDrawer onClose={() => setAdding(false)} onCreated={handleCreated} />}
    </>
  )
}
