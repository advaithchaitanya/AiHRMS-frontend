/**
 * Purpose: The Add employee fields (names, employee code, department, designation, office email and
 * initial password with a visibility toggle). Presentational: values, labels, options and errors
 * come from AddEmployeeDrawer.
 */
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../../shared/ui/inputs/Select.jsx'
import { EMPLOYEE_LIMITS } from '../employees.api.js'

/**
 * @param {{ values: Record<string, string>, errors: Record<string, string>, labels: Record<string, string>,
 *           departmentOptions: { value: string, label: string }[], designationOptions: { value: string, label: string }[],
 *           departmentHelp?: string, designationHelp?: string, lookupsDisabled: boolean,
 *           onChange: (field: string, value: string) => void }} props
 */
export function EmployeeCreationForm({ values, errors, labels, departmentOptions, designationOptions, departmentHelp, designationHelp, lookupsDisabled, onChange }) {
  const [showPassword, setShowPassword] = useState(false)
  const bind = (field) => ({ value: values[field], error: errors[field], onChange: (event) => onChange(field, event.target.value) })

  return (
    <>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label={labels.firstName} required maxLength={EMPLOYEE_LIMITS.name} autoComplete="off" data-autofocus {...bind('firstName')} />
        <Input label={`${labels.middleName} (optional)`} maxLength={EMPLOYEE_LIMITS.name} autoComplete="off" {...bind('middleName')} />
      </div>
      <Input label={labels.lastName} required maxLength={EMPLOYEE_LIMITS.name} autoComplete="off" {...bind('lastName')} />
      <Input label={labels.code} required maxLength={EMPLOYEE_LIMITS.code} autoComplete="off" spellCheck={false} help="Must be unique in your organization." {...bind('code')} />
      <Select
        label={labels.department}
        required
        emptyLabel={`Choose a ${labels.department.toLowerCase()}`}
        options={departmentOptions}
        disabled={lookupsDisabled}
        help={departmentHelp}
        {...bind('departmentId')}
      />
      <Select
        label={labels.designation}
        required
        emptyLabel={`Choose a ${labels.designation.toLowerCase()}`}
        options={designationOptions}
        disabled={lookupsDisabled}
        help={designationHelp}
        {...bind('designationId')}
      />
      <Input label={labels.email} required type="email" inputMode="email" autoComplete="off" spellCheck={false} maxLength={EMPLOYEE_LIMITS.email} {...bind('email')} />
      <Input
        label="Initial password"
        required
        type={showPassword ? 'text' : 'password'}
        autoComplete="new-password"
        spellCheck={false}
        help={`At least ${EMPLOYEE_LIMITS.passwordMin} characters. Share it with the employee securely; it can't be viewed again.`}
        {...bind('password')}
        addon={
          <IconButton
            icon={showPassword ? EyeOff : Eye}
            label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            size={20}
            onClick={() => setShowPassword((value) => !value)}
          />
        }
      />
    </>
  )
}
