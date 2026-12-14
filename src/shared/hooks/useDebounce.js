/**
 * Purpose: Returns a value that only updates after it has stopped changing for `delay` ms, used to
 * debounce server-side search requests.
 */
import { useEffect, useState } from 'react'

export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
