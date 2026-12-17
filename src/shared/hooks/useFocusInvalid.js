/**
 * Purpose: Brings the first field marked as invalid into view and focuses it, for forms longer than
 * the screen.
 */
import { useEffect, useRef } from 'react'

/** @param {unknown} error  set (as a new object) each time saving fails  @returns a ref for the element around the fields */
export function useFocusInvalid(error) {
  const ref = useRef(null)
  useEffect(() => {
    const invalid = error && ref.current?.querySelector('[aria-invalid="true"]')
    invalid?.scrollIntoView({ block: 'center' })
    invalid?.focus()
  }, [error])
  return ref
}
