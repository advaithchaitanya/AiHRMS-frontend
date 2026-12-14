/**
 * Purpose: Submits a new employee exactly once at a time: trims the values, calls createEmployee,
 * exposes the pending state, and converts server field errors to form field names.
 */
import { useCallback, useRef, useState } from 'react'
import { CREATION_FIELD_MAP, createEmployee } from '../employees.api.js'

export function useCreateEmployee() {
  const pendingRef = useRef(false)
  const [submitting, setSubmitting] = useState(false)

  /** Resolves with the created directory row; rejects with the ApiError plus `formFieldErrors`. */
  const create = useCallback(async (values) => {
    if (pendingRef.current) return null
    pendingRef.current = true
    setSubmitting(true)
    try {
      return await createEmployee({
        firstName: values.firstName.trim(),
        middleName: values.middleName.trim() || null,
        lastName: values.lastName.trim(),
        code: values.code.trim(),
        email: values.email.trim(),
        departmentId: values.departmentId,
        designationId: values.designationId,
        password: values.password,
      })
    } catch (error) {
      const fields = error?.fieldErrors ?? {}
      error.formFieldErrors = Object.fromEntries(Object.entries(fields).map(([key, message]) => [CREATION_FIELD_MAP[key] ?? key, message]))
      throw error
    } finally {
      pendingRef.current = false
      setSubmitting(false)
    }
  }, [])

  return { create, submitting }
}
