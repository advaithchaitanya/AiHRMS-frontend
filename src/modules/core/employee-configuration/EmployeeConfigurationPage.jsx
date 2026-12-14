/**
 * Purpose: Employee configuration frame (V4.1): back button, breadcrumbs, heading, the Employee
 * fields / Collection fields tabs and the active tab. Loads the tenant configuration once and
 * shares it with both tabs through the outlet context.
 */
import { Outlet, useOutletContext } from 'react-router'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { useSession } from '../../../auth/useSession.js'
import { getTenantConfiguration } from '../../../shared/domain/tenant-configuration/tenantConfiguration.api.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { Tabs } from '../../../shared/ui/navigation/Tabs.jsx'
import { CORE_PATHS } from '../paths.js'

export function EmployeeConfigurationPage() {
  const { tenant } = useSession()
  const configuration = useApiQuery((signal) => getTenantConfiguration(signal), ['configuration', tenant?.id])

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Employee configuration' }]}
        title="Employee configuration"
        description="Control the information collected for your employees."
      />
      <Tabs
        label="Employee configuration"
        tabs={[
          { to: CORE_PATHS.employeeFields, label: 'Employee fields' },
          { to: CORE_PATHS.collectionFields, label: 'Collection fields' },
        ]}
      />
      <Outlet context={configuration} />
    </>
  )
}

/** The configuration query loaded by EmployeeConfigurationPage: { data, error, loading, reload }. */
export const useConfigurationQuery = () => useOutletContext()
