/**
 * Purpose: The Add employee fields (names, employee code, department, designation, office email and
 * initial password with a visibility toggle). Presentational: values, labels and errors
 * come from AddEmployeeDrawer.
 */
import { PASSWORD_MIN } from '../../../../shared/domain/employee/passwordRules.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { PasswordInput } from '../../../../shared/ui/inputs/PasswordInput.jsx'
import { PlacementFields } from '../components/PlacementFields.jsx'
import { EMPLOYEE_LIMITS } from '../employees.api.js'

/**
 * @param {{ values: Record<string, string>, errors: Record<string, string>, labels: Record<string, string>,
 *           onChange: (changes: Record<string, string>) => void }} props
 */
export function EmployeeCreationForm({ values, errors, labels, onChange }) {
  const bind = (field) => ({ value: values[field], error: errors[field], onChange: (event) => onChange({ [field]: event.target.value }) })

  return (
    <>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label={labels.firstName} required maxLength={EMPLOYEE_LIMITS.name} autoComplete="off" data-autofocus {...bind('firstName')} />
        <Input label={`${labels.middleName} (optional)`} maxLength={EMPLOYEE_LIMITS.name} autoComplete="off" {...bind('middleName')} />
      </div>
      <Input label={labels.lastName} required maxLength={EMPLOYEE_LIMITS.name} autoComplete="off" {...bind('lastName')} />
      <Input label={labels.code} required maxLength={EMPLOYEE_LIMITS.code} autoComplete="off" spellCheck={false} help="Letters, digits and - _ / . Must be unique in your organization." {...bind('code')} />
      <PlacementFields labels={labels} value={{ departmentId: values.departmentId, designationId: values.designationId }} errors={errors} onChange={onChange} />
      <Input label={labels.email} required type="email" inputMode="email" autoComplete="off" spellCheck={false} maxLength={EMPLOYEE_LIMITS.email} {...bind('email')} />
      <PasswordInput
        label="Initial password"
        required
        autoComplete="new-password"
        help={`At least ${PASSWORD_MIN} characters. Share it with the employee securely; it can't be viewed again.`}
        {...bind('password')}
      />
    </>
  )
}
