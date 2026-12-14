/**
 * Purpose: Minimal query hook for read endpoints: runs a fetcher with an AbortSignal whenever its
 * key changes, ignores stale responses, and exposes data, error, loading state and reload().
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { isAbort } from '../api/apiError.js'

/**
 * @param {(signal: AbortSignal) => Promise<any>} fetcher  latest fetcher (read through a ref)
 * @param {unknown[]} key  primitives that identify the request; a change refetches
 */
export function useApiQuery(fetcher, key) {
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const [state, setState] = useState({ data: undefined, error: null, loading: true })
  const [version, setVersion] = useState(0)
  const keyString = JSON.stringify(key)

  useEffect(() => {
    const controller = new AbortController()
    // New key: keep showing the last data but flag the refetch (e.g. while search text changes).
    setState((s) => (s.loading ? s : { ...s, loading: true }))
    fetcherRef
      .current(controller.signal)
      .then(
        (data) => setState({ data, error: null, loading: false }),
        (error) => {
          if (!isAbort(error)) setState((s) => ({ data: s.data, error, loading: false }))
        },
      )
    return () => controller.abort()
  }, [keyString, version])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null, loading: true }))
    setVersion((v) => v + 1)
  }, [])

  return { ...state, reload }
}
