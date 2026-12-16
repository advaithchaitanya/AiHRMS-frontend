/**
 * Purpose: Waits for the session to resolve, sends signed-out users to sign-in (remembering where
 * they were going), asks for a new password when the current one is temporary, and renders protected
 * screens only for tenant administrators. This is a UX guard only; the backend authorizes every request.
 */
import { ShieldAlert } from 'lucide-react'
import { Navigate, useLocation } from 'react-router'
import { APP_PATHS } from '../app/config/appPaths.js'
import { Button } from '../shared/ui/buttons/Button.jsx'
import { EmptyState } from '../shared/ui/feedback/EmptyState.jsx'
import { LoadingSpinner } from '../shared/ui/feedback/LoadingSpinner.jsx'
import { RequiredPasswordChange } from './RequiredPasswordChange.jsx'
import { useSession } from './useSession.js'

export function RequireTenantAdmin({ children }) {
  const { status, user, signOut } = useSession()
  const location = useLocation()

  if (status === 'loading') {
    return <LoadingSpinner label="Checking your session…" className="min-h-screen" />
  }

  if (status !== 'authenticated') {
    return <Navigate to={APP_PATHS.login} replace state={{ from: location }} />
  }

  if (!user?.isTenantAdmin) {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <EmptyState
          icon={ShieldAlert}
          title="Tenant administrators only"
          description="Your account is signed in, but this portal is only available to tenant administrators."
          action={<Button onClick={signOut}>Sign out</Button>}
        />
      </main>
    )
  }

  if (user.passwordChangeRequired) return <RequiredPasswordChange />

  return children
}
