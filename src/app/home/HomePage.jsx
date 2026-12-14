/**
 * Purpose: Home (V4.1): the tenant's company card, a greeting for the signed-in administrator and
 * the two quick-access shortcuts. Uses only the real session, branding and setup data; anything
 * the backend cannot provide yet falls back to neutral content, never sample values.
 */
import { useSession } from '../../auth/useSession.js'
import { CORE_PATHS } from '../../modules/core/paths.js'
import { getSetupStatus } from '../../modules/core/setup/setup.api.js'
import { isUnavailable } from '../../shared/api/apiError.js'
import { useApiQuery } from '../../shared/hooks/useApiQuery.js'
import { Breadcrumbs } from '../../shared/ui/navigation/Breadcrumbs.jsx'
import { getBranding } from '../branding/branding.api.js'
import { CompanyIdentity } from './components/CompanyIdentity.jsx'
import { QuickAccess } from './components/QuickAccess.jsx'
import { WelcomeGreeting } from './components/WelcomeGreeting.jsx'

function brandingEditReason(error) {
  if (isUnavailable(error)) return "Branding can't be saved yet: the backend has no branding storage."
  if (error) return "Branding couldn't be loaded, so it can't be edited right now."
  return undefined
}

export function HomePage() {
  const { user, tenant } = useSession()
  const branding = useApiQuery((signal) => getBranding(signal), [tenant?.id])
  const setup = useApiQuery((signal) => getSetupStatus(signal), [tenant?.id])

  return (
    <div className="mx-auto max-w-[1160px]">
      <Breadcrumbs items={[{ label: 'Home' }]} />
      <CompanyIdentity
        tenantName={tenant?.name}
        branding={branding.data}
        // There is no editor to open until branding can be persisted, so the action stays disabled.
        editDisabledReason={branding.loading ? 'Loading branding…' : (brandingEditReason(branding.error) ?? "Branding editing isn't available in this version.")}
      />
      <WelcomeGreeting firstName={user?.firstName} />
      <QuickAccess setupPath={CORE_PATHS.setup} employeesPath={CORE_PATHS.employees} setupStatus={setup.data} />
    </div>
  )
}
