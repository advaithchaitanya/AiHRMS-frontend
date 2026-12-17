/**
 * Purpose: Employee directory (V4.1, full width, no Setup sidebar): debounced server-side search by
 * name or code, filters, sorting (?sort=), the chosen columns (by default name with avatar and code,
 * department, designation, status) linking to each profile, pagination, and the Add employee action (enabled once the backend supports it and the
 * tenant has completed setup). Cells stay on one line and the table scrolls sideways, as in V4.1.
 * Shows genuine loading, empty, error and not-connected states.
 */
import { Columns3, ListFilter, Plus, Users, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { useSession } from '../../../auth/useSession.js'
import { useDebounce } from '../../../shared/hooks/useDebounce.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { Avatar } from '../../../shared/ui/data-display/Avatar.jsx'
import { DataTable } from '../../../shared/ui/data-display/DataTable.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { controlClass } from '../../../shared/ui/inputs/FormField.jsx'
import { SearchInput } from '../../../shared/ui/inputs/SearchInput.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { Pagination } from '../../../shared/ui/navigation/Pagination.jsx'
import { formatPersonName, getInitials } from '../../../shared/utils/getInitials.js'
import { employeeProfilePath } from '../paths.js'
import { getSetupStatus } from '../setup/setup.api.js'
import { EmploymentStatusTag } from './components/EmploymentStatusTag.jsx'
import { AddEmployeeDrawer } from './creation/AddEmployeeDrawer.jsx'
import { ColumnValue } from './directory/ColumnValue.jsx'
import { DirectoryColumns } from './directory/DirectoryColumns.jsx'
import { DirectoryFilters } from './directory/DirectoryFilters.jsx'
import { NO_FILTERS, toSearchFilters } from './directory/filters.js'
import { useDirectoryColumns } from './directory/useDirectoryColumns.js'
import { useDirectoryState } from './directory/useDirectoryState.js'
import { DIRECTORY_AVAILABLE, EMPLOYEE_CREATION_AVAILABLE, searchEmployees } from './employees.api.js'

const NAME_COLUMN = {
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
}

// Keys as in DEFAULT_COLUMNS (directory/useDirectoryColumns.js).
const ROW_COLUMNS = [
  { key: 'department', header: 'Department', className: 'whitespace-nowrap', render: (row) => row.department ?? <span className="text-ink-2">Not assigned</span> },
  { key: 'designation', header: 'Designation', className: 'whitespace-nowrap', render: (row) => row.designation ?? <span className="text-ink-2">Not assigned</span> },
  { key: 'employment_status', header: 'Status', className: 'whitespace-nowrap', render: (row) => <EmploymentStatusTag status={row.employmentStatus} /> },
]

const toColumn = (field) => ({ key: field.id, header: field.label, className: 'whitespace-nowrap', render: (row) => <ColumnValue field={field} value={row.values[field.id]} /> })

// The URL value of each sort order; the first is the default.
const SORTS = {
  name: { label: 'Name, A to Z', sort: { field: 'name', direction: 'asc' } },
  '-name': { label: 'Name, Z to A', sort: { field: 'name', direction: 'desc' } },
  code: { label: 'Code, ascending', sort: { field: 'employee_code', direction: 'asc' } },
  '-code': { label: 'Code, descending', sort: { field: 'employee_code', direction: 'desc' } },
}

/** Why Add employee is disabled, or null when it can be used. */
function addBlockedReason(setup) {
  if (!EMPLOYEE_CREATION_AVAILABLE) return "Adding employees isn't available yet."
  if (setup.loading && !setup.data) return 'Checking organization setup…'
  if (setup.error) return "Organization setup couldn't be checked, so employees can't be added right now."
  if (!setup.data?.completed) return 'Finish organization setup before adding employees.'
  return null
}

export function EmployeesPage() {
  const { tenant } = useSession()
  const toast = useToast()
  const { search, setSearch, debouncedSearch, filters, setFilters } = useDirectoryState(tenant?.id)
  const [panel, setPanel] = useState(null) // 'filters' or 'columns', the one that is open
  const togglePanel = (name) => setPanel((open) => (open === name ? null : name))
  const [panelKey, setPanelKey] = useState(0) // a new key loads the filters' fields and options again
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const sortKey = Object.hasOwn(SORTS, params.get('sort') ?? '') ? params.get('sort') : 'name'
  const [adding, setAdding] = useState(false)
  const { request, count: filterCount } = toSearchFilters(filters)
  const filterKey = useDebounce(JSON.stringify(request) ?? '') // several quick choices are one request
  const columns = useDirectoryColumns(tenant?.id, panel === 'columns')
  const extraKey = columns.waiting ? null : JSON.stringify(columns.extra.map((field) => field.id))
  const loadedKey = useDebounce(extraKey)
  const query = usePagedQuery(
    async (page, signal) => {
      if (loadedKey === null) return null
      const columnIds = JSON.parse(loadedKey)
      const result = await searchEmployees({ search: debouncedSearch, filters: filterKey ? JSON.parse(filterKey) : undefined, columns: columnIds, sort: SORTS[sortKey].sort, page }, signal)
      return { ...result, columnIds }
    },
    ['employees', tenant?.id, debouncedSearch, filterKey, sortKey],
    loadedKey, // other columns, same page
  )
  const setup = useApiQuery((signal) => getSetupStatus(signal), ['setup', tenant?.id])
  const blockedReason = addBlockedReason(setup)

  const { data, page, pageCount, setPage } = query

  function handleCreated(employee) {
    setAdding(false)
    toast.show(`${formatPersonName(employee)} added.`)
    query.reload()
  }

  // A field or option in the filters was archived or removed meanwhile.
  const filterGone = query.error?.status === 400 && Object.keys(query.error.fieldErrors).some((path) => path.startsWith('filters'))
  const anyFilter = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)
  function handleClearFilters() {
    setFilters(NO_FILTERS)
    if (filterGone) setPanelKey((key) => key + 1)
  }
  const clearFilters = (
    <Button variant="link" size="sm" icon={X} onClick={handleClearFilters}>
      Clear filters
    </Button>
  )

  // A chosen field was archived meanwhile: loading the fields again drops it, and the list follows.
  const columnGone = query.error?.status === 400 && Object.keys(query.error.fieldErrors).some((path) => path.startsWith('columns'))
  const reloadColumns = columns.reload
  useEffect(() => {
    if (columnGone) reloadColumns()
  }, [columnGone, reloadColumns])
  const recovering = columnGone && (columns.loading || extraKey !== loadedKey || query.loading)

  // A new column appears together with its values.
  const shownColumns = [
    NAME_COLUMN,
    ...ROW_COLUMNS.filter((column) => columns.chosen.includes(column.key)),
    ...columns.extra.filter((field) => data?.columnIds.includes(field.id)).map(toColumn),
  ]
  const narrowedBy = [debouncedSearch && 'search', filterKey && 'filters'].filter(Boolean).join(' and ')

  let body
  if ((!data && !query.error) || recovering) body = <LoadingSpinner label="Loading employees…" />
  else if (filterGone) body = <EmptyState icon={ListFilter} title="These filters no longer work" description="A field or option you filtered by has been changed or removed. Clear the filters and choose again." action={clearFilters} />
  else if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else
    body = (
      <>
        <p className="mt-[18px] mb-[11px] text-xs text-ink-2" role="status">
          {data.total} {data.total === 1 ? 'employee' : 'employees'}
          {narrowedBy && ` ${data.total === 1 ? 'matches' : 'match'} your ${narrowedBy}`}
        </p>
        <DataTable
          caption="Employees"
          columns={shownColumns}
          rows={data.items}
          getRowKey={(row) => row.id}
          busy={query.loading}
          empty={
            narrowedBy ? (
              <EmptyState
                icon={Users}
                title={`No employees match your ${narrowedBy}`}
                description={filterKey ? 'Try fewer or other filters.' : 'Check the spelling or search by employee code.'}
                action={filterKey && clearFilters}
              />
            ) : (
              <EmptyState icon={Users} title="No employees yet" description="Employees appear here once they are added to your organization." />
            )
          }
        />
        <Pagination page={page} pageCount={pageCount} onPage={setPage} />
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
            onChange={setSearch}
            disabled={!DIRECTORY_AVAILABLE}
          />
          <div className="w-44">
            <select
              aria-label="Sort employees"
              className={controlClass(false)}
              value={sortKey}
              onChange={(event) => setParams(event.target.value === 'name' ? {} : { sort: event.target.value }, { replace: true, state: location.state })}
            >
              {Object.entries(SORTS).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <Button
            icon={ListFilter}
            variant={filterCount ? 'selected' : 'secondary'}
            aria-expanded={panel === 'filters'}
            aria-controls={panel === 'filters' ? 'directory-filters' : undefined}
            disabled={!DIRECTORY_AVAILABLE}
            onClick={() => togglePanel('filters')}
          >
            {filterCount ? `Filters (${filterCount})` : 'Filters'}
          </Button>
          <Button
            icon={Columns3}
            variant={columns.isDefault ? 'secondary' : 'selected'}
            aria-expanded={panel === 'columns'}
            aria-controls={panel === 'columns' ? 'directory-columns' : undefined}
            disabled={!DIRECTORY_AVAILABLE}
            onClick={() => togglePanel('columns')}
          >
            Columns
          </Button>
          {anyFilter && clearFilters}
        </div>
        {panel === 'filters' && <DirectoryFilters key={panelKey} id="directory-filters" tenantId={tenant?.id} filters={filters} onChange={setFilters} />}
        {panel === 'columns' && <DirectoryColumns id="directory-columns" columns={columns} />}
        {panel !== 'columns' && columns.error && !columns.available && (
          <p role="alert" className="mt-3 flex flex-wrap items-center gap-x-2 text-[13px] text-ink-2">
            Some of your columns couldn't be loaded.
            <Button variant="link" size="sm" onClick={columns.reload}>
              Try again
            </Button>
          </p>
        )}
        {body}
      </section>

      {adding && <AddEmployeeDrawer onClose={() => setAdding(false)} onCreated={handleCreated} />}
    </>
  )
}
