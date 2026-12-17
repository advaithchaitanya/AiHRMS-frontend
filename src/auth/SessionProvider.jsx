/**
 * Purpose: Owns session state (loading, signed in, signed out), the signed-in administrator and
 * tenant, and the sign-in, sign-out and change-password actions. Restores the session on load, and
 * checks it again when any request is refused because of it: an ended session goes to sign-in, a
 * required password change to its own screen. Credentials go straight to session.api.js and are
 * never kept in state or browser storage. Signing out swaps the whole signed-in tree away, which
 * cancels its requests and drops tenant data held in pages.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isAbort } from '../shared/api/apiError.js'
import { onSessionProblem } from '../shared/api/httpClient.js'
import { changePassword as apiChangePassword, fetchSession, signIn as apiSignIn, signOut as apiSignOut } from './session.api.js'
import { SessionContext } from './useSession.js'

const SIGNED_OUT = { status: 'unauthenticated', user: null, tenant: null, expired: false }
const signedIn = (data) => ({ status: 'authenticated', ...data, expired: false })

export function SessionProvider({ children }) {
  const [session, setSession] = useState({ ...SIGNED_OUT, status: 'loading' })
  const [restoreError, setRestoreError] = useState(null)
  const recheckingRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchSession(controller.signal).then(
      (data) => setSession(data ? signedIn(data) : SIGNED_OUT),
      (error) => {
        if (isAbort(error)) return
        setSession(SIGNED_OUT)
        setRestoreError(error)
      },
    )
    return () => controller.abort()
  }, [])

  /** Asks the server for the session again. If it can't be reached, nothing changes. */
  const refresh = useCallback(async () => {
    if (recheckingRef.current) return
    recheckingRef.current = true
    try {
      const data = await fetchSession()
      setSession((current) => {
        if (current.status !== 'authenticated') return current
        return data ? signedIn(data) : { ...SIGNED_OUT, expired: true }
      })
    } catch {
      // Keep the current state; the page that was refused shows its own error.
    } finally {
      recheckingRef.current = false
    }
  }, [])

  // One refused request isn't proof (it may have started before a new cookie arrived), so the server is asked.
  useEffect(() => onSessionProblem(refresh), [refresh])

  const signIn = useCallback(async (credentials) => {
    const data = await apiSignIn(credentials)
    setRestoreError(null)
    setSession(signedIn(data))
  }, [])

  const signOut = useCallback(async () => {
    try {
      await apiSignOut()
    } finally {
      // Even if the server call fails, the browser stops presenting the signed-in state.
      setSession(SIGNED_OUT)
    }
  }, [])

  const changePassword = useCallback(async (passwords) => {
    await apiChangePassword(passwords)
    setSession((current) => (current.user ? { ...current, user: { ...current.user, passwordChangeRequired: false } } : current))
  }, [])

  const value = useMemo(() => ({ ...session, restoreError, signIn, signOut, changePassword, refresh }), [session, restoreError, signIn, signOut, changePassword, refresh])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
