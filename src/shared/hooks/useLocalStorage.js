/**
 * Purpose: Persists a small, non-sensitive UI preference (e.g. sidebar collapsed) in localStorage.
 * Never use it for tenant data, employee data, search terms, filters or credentials.
 */
import { useCallback, useState } from 'react'

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

/**
 * @template T
 * @param {string} key  namespaced key, e.g. 'hrms.ui.sidebarCollapsed'
 * @param {T} fallback
 * @returns {[T, (value: T | ((prev: T) => T)) => void]}
 */
export function useLocalStorage(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback))

  const update = useCallback(
    (next) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved))
        } catch {
          // Storage can be full or blocked; the preference then lasts for this page only.
        }
        return resolved
      })
    },
    [key],
  )

  return [value, update]
}
