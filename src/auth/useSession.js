/**
 * Purpose: The session context and the useSession() hook through which the app reads the signed-in
 * administrator, their tenant, the session status and the sign-in/sign-out actions.
 */
import { createContext, useContext } from 'react'

export const SessionContext = createContext(null)

/**
 * @returns {{ status: 'loading' | 'authenticated' | 'unauthenticated',
 *             user: null | { id: string, firstName: string, middleName: string, lastName: string, email: string, photoUrl: string|null, isTenantAdmin: boolean },
 *             tenant: null | { id: string, name: string, code: string },
 *             restoreError: unknown,
 *             signIn: (credentials: { email: string, password: string }) => Promise<void>,
 *             signOut: () => Promise<void> }}
 */
export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used inside <SessionProvider>')
  return context
}
