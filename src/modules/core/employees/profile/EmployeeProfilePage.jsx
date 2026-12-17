/**
 * Purpose: Employee profile page (/employees/:employeeId): loads the tenant configuration and the
 * employee, and shows every configured field and collection in the Profile view or, with
 * ?view=table, the Table view, with the actions on the employee. Shows genuine loading, error, not-found and not-connected states.
 */
import { useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { APP_PATHS } from '../../../../app/config/appPaths.js'
import { useSession } from '../../../../auth/useSession.js'
import { getTenantConfiguration } from '../../../../shared/domain/tenant-configuration/tenantConfiguration.api.js'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { BackButton } from '../../../../shared/ui/navigation/BackButton.jsx'
import { Breadcrumbs } from '../../../../shared/ui/navigation/Breadcrumbs.jsx'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'
import { CORE_PATHS } from '../../paths.js'
import { EmployeeActions } from '../actions/EmployeeActions.jsx'
import { getEmployeeProfile } from '../employees.api.js'
import { resolveProfileSections } from '../utils/resolveProfileSections.js'
import { EmployeeProfileHeader } from './EmployeeProfileHeader.jsx'
import { EmployeeProfileView } from './EmployeeProfileView.jsx'
import { EmployeeTableView } from './EmployeeTableView.jsx'

export function EmployeeProfilePage() {
  const { employeeId } = useParams()
  const { tenant } = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const view = searchParams.get('view') === 'table' ? 'table' : 'profile'

  const configuration = useApiQuery((signal) => getTenantConfiguration(signal), ['configuration', tenant?.id])
  const profile = useApiQuery((signal) => getEmployeeProfile(employeeId, signal), ['employee-profile', tenant?.id, employeeId])
  // While another employee is loading, the query still has the one shown before.
  const employee = profile.data?.id === employeeId?.toLowerCase() ? profile.data : null
  const sections = useMemo(() => (configuration.data && employee ? resolveProfileSections(configuration.data, employee) : null), [configuration.data, employee])

  const reloading = profile.loading || configuration.loading

  function reload() {
    configuration.reload()
    profile.reload()
  }

  function changeView(next) {
    setSearchParams(
      (params) => {
        const updated = new URLSearchParams(params)
        if (next === 'table') updated.set('view', 'table')
        else updated.delete('view')
        return updated
      },
      { replace: true },
    )
  }

  const content = { sections, profile: employee, reloading, onReload: reload }
  const name = employee ? formatPersonName(employee) : 'Employee'
  // 400: the id in the address can't be anyone's.
  const failed = profile.error?.status === 400 ? { status: 404 } : (profile.error ?? configuration.error)

  let body
  if (failed) body = <ErrorState error={failed} onRetry={profile.error ? profile.reload : configuration.reload} />
  else if (!sections) body = <LoadingSpinner label="Loading employee…" />
  else
    body = (
      <>
        <EmployeeProfileHeader
          profile={employee}
          actions={<EmployeeActions key={employee.id} profile={employee} sections={sections} reloading={reloading} onReload={reload} />}
          view={view}
          onViewChange={changeView}
        />
        {view === 'table' ? <EmployeeTableView {...content} /> : <EmployeeProfileView {...content} />}
      </>
    )

  return (
    <>
      <BackButton to={CORE_PATHS.employees} label="Back to employees" />
      <div className="mb-4">
        <Breadcrumbs items={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Employees', to: CORE_PATHS.employees }, { label: name }]} />
      </div>
      {failed && <h1 className="sr-only">{name}</h1>}
      {body}
    </>
  )
}
