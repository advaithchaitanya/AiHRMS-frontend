/**
 * Purpose: The three change-password inputs. Presentational: the state comes from useChangePassword().
 */
import { PASSWORD_MIN } from '../shared/domain/employee/passwordRules.js'
import { PasswordInput } from '../shared/ui/inputs/PasswordInput.jsx'

/** @param {{ form: ReturnType<typeof import('./useChangePassword.js').useChangePassword>, currentLabel?: string }} props */
export function ChangePasswordFields({ form, currentLabel = 'Current password' }) {
  const bind = (field) => ({ name: field, value: form.values[field], error: form.errors[field], onChange: (event) => form.handleChange(field, event.target.value) })

  return (
    <>
      <PasswordInput label={currentLabel} required autoComplete="current-password" data-autofocus {...bind('currentPassword')} />
      <PasswordInput label="New password" required autoComplete="new-password" help={`At least ${PASSWORD_MIN} characters.`} {...bind('newPassword')} />
      <PasswordInput label="Confirm new password" required autoComplete="new-password" {...bind('confirmPassword')} />
    </>
  )
}
