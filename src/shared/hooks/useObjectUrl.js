/**
 * Purpose: A temporary address for a file or blob held in memory, released when it is no longer shown.
 */
import { useEffect, useState } from 'react'

/** @param {Blob|null} blob  @returns {string|null} */
export function useObjectUrl(blob) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (!blob) return undefined
    const next = URL.createObjectURL(blob)
    setUrl(next)
    return () => {
      URL.revokeObjectURL(next)
      setUrl(null)
    }
  }, [blob])
  return url
}
