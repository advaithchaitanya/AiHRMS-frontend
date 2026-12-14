/**
 * Purpose: Owns session state (loading, signed in, signed out), the signed-in administrator and
 * tenant, and the sign-in and sign-out actions. Restores the session on load. Credentials go
 * straight to session.api.js and are never kept in state or browser storage. Signing out swaps
 * the whole signed-in tree away, which cancels its requests and drops tenant data held in pages.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { isAbort } from '../shared/api/apiError.js'
import { fetchSession, signIn as apiSignIn, signOut as apiSignOut } from './session.api.js'
import { SessionContext } from './useSession.js'

const SIGNED_OUT = { status: 'unauthenticated', user: null, tenant: null }

export function SessionProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null, tenant: null })
  const [restoreError, setRestoreError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchSession(controller.signal).then(
      (data) => setSession(data ? { status: 'authenticated', ...data } : SIGNED_OUT),
      (error) => {
        if (isAbort(error)) return
        setSession(SIGNED_OUT)
        setRestoreError(error)
      },
    )
    return () => controller.abort()
  }, [])

  const signIn = useCallback(async (credentials) => {
    const data = await apiSignIn(credentials)
    setRestoreError(null)
    setSession({ status: 'authenticated', ...data })
  }, [])

  const signOut = useCallback(async () => {
    try {
      await apiSignOut()
    } finally {
      // Even if the server call fails, the browser stops presenting the signed-in state.
      setSession(SIGNED_OUT)
    }
  }, [])

  const value = useMemo(() => ({ ...session, restoreError, signIn, signOut }), [session, restoreError, signIn, signOut])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
