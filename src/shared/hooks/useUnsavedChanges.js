/**
 * Purpose: Guards unsaved form drafts. While `dirty` is true it blocks in-app route changes (the
 * caller shows a confirmation from the returned blocker) and asks the browser to confirm reloads
 * or tab closes.
 */
import { useEffect } from 'react'
import { useBlocker } from 'react-router'

/**
 * @param {boolean} dirty
 * @returns {{ blocked: boolean, proceed: () => void, stay: () => void }}
 */
export function useUnsavedChanges(dirty) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return undefined
    const onBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  return {
    blocked: blocker.state === 'blocked',
    proceed: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
  }
}
