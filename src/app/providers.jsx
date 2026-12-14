/**
 * Purpose: Composes the app-wide React providers around the router: the session and the toast
 * queue (outside the router so a toast survives navigation and sign-out).
 */
import { SessionProvider } from '../auth/SessionProvider.jsx'
import { ToastProvider } from '../shared/ui/feedback/ToastProvider.jsx'

export function AppProviders({ children }) {
  return (
    <SessionProvider>
      <ToastProvider>{children}</ToastProvider>
    </SessionProvider>
  )
}
