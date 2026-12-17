/**
 * Purpose: Home (V4.1): the tenant's company card, a greeting for the signed-in administrator and
 * the two quick-access shortcuts. Uses only the real session, branding and setup data; anything
 * missing falls back to neutral content, never sample values.
 */
import { useState } from 'react'
import { useSession } from '../../auth/useSession.js'
import { CORE_PATHS } from '../../modules/core/paths.js'
import { getSetupStatus } from '../../modules/core/setup/setup.api.js'
import { useApiQuery } from '../../shared/hooks/useApiQuery.js'
import { useToast } from '../../shared/ui/feedback/ToastProvider.jsx'
import { Breadcrumbs } from '../../shared/ui/navigation/Breadcrumbs.jsx'
import { getBranding } from '../branding/branding.api.js'
import { EditBrandingDrawer } from '../branding/EditBrandingDrawer.jsx'
import { CompanyIdentity } from './components/CompanyIdentity.jsx'
import { QuickAccess } from './components/QuickAccess.jsx'
import { WelcomeGreeting } from './components/WelcomeGreeting.jsx'

function brandingEditReason({ loading, error }) {
  if (loading) return 'Loading branding…'
  if (error) return "Branding couldn't be loaded, so it can't be edited right now."
  return undefined
}

export function HomePage() {
  const { user, tenant } = useSession()
  const branding = useApiQuery((signal) => getBranding(signal), [tenant?.id])
  const [editing, setEditing] = useState(false)
  const toast = useToast()
  const setup = useApiQuery((signal) => getSetupStatus(signal), [tenant?.id])

  function finishEditing(message) {
    setEditing(false)
    branding.reload()
    if (message) toast.show(message)
  }

  return (
    <div className="mx-auto max-w-[1160px]">
      <Breadcrumbs items={[{ label: 'Home' }]} />
      <CompanyIdentity
        tenantName={tenant?.name}
        branding={branding.data}
        editDisabledReason={brandingEditReason(branding)}
        onRetry={branding.error ? branding.reload : undefined}
        onEdit={() => setEditing(true)}
      />
      <WelcomeGreeting firstName={user?.firstName} />
      <QuickAccess setupPath={CORE_PATHS.setup} employeesPath={CORE_PATHS.employees} setupStatus={setup.data} />
      {editing && <EditBrandingDrawer branding={branding.data} tenantName={tenant?.name} onClose={() => setEditing(false)} onReload={() => finishEditing()} onSaved={() => finishEditing('Branding saved.')} />}
    </div>
  )
}
