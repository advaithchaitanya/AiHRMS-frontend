/**
 * Purpose: State and submit logic for changing one's own password, shared by the drawer in the
 * account menu and the screen shown after a reset: checks, one submit at a time, and the server's
 * messages under their fields. The passwords live only in this state while the form is open.
 */
import { useRef, useState } from 'react'
import { passwordProblem } from '../shared/domain/employee/passwordRules.js'
import { useSession } from './useSession.js'

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' }

function validate({ currentPassword, newPassword, confirmPassword }, email) {
  const errors = {}
  if (!currentPassword) errors.currentPassword = 'Enter your current password.'
  if (!newPassword) errors.newPassword = 'Enter a new password.'
  else {
    const problem = newPassword === currentPassword ? 'Choose a password that is different from the current one.' : passwordProblem(newPassword, { email })
    if (problem) errors.newPassword = problem
    else if (confirmPassword !== newPassword) errors.confirmPassword = 'The two passwords are not the same.'
  }
  return errors
}

/** @param {{ onChanged?: () => void }} [options]  called once the server has confirmed the change */
export function useChangePassword({ onChanged } = {}) {
  const { user, changePassword } = useSession()
  const pendingRef = useRef(false)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (pendingRef.current) return
    const problems = validate(values, user?.email)
    setErrors(problems)
    setFormError(null)
    if (Object.keys(problems).length) return

    pendingRef.current = true
    setSubmitting(true)
    try {
      await changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword })
      onChanged?.()
    } catch (error) {
      const fields = error?.fieldErrors ?? {}
      setErrors(fields)
      if (!fields.currentPassword && !fields.newPassword) setFormError(error?.message || "The password couldn't be changed. Try again.")
    } finally {
      pendingRef.current = false
      setSubmitting(false)
    }
  }

  return { values, errors, formError, submitting, dirty: Object.values(values).some(Boolean), handleChange, handleSubmit }
}
