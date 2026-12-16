/**
 * Purpose: Client-side checks for the Add employee form (required fields, lengths, email format,
 * designation-department compatibility, password rules). The backend repeats every check and
 * also enforces uniqueness, which the browser cannot know.
 */
import { passwordProblem } from '../../../../shared/domain/employee/passwordRules.js'
import { isDesignationCompatible } from '../../../../shared/domain/organization/organizationLookup.api.js'
import { EMPLOYEE_LIMITS } from '../employees.api.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * @param {{ firstName: string, middleName: string, lastName: string, code: string, email: string,
 *           departmentId: string, designationId: string, password: string }} values  raw form values
 * @param {{ labels: Record<string, string>, designations: { id: string, departmentId: string|null }[] }} context
 * @returns {Record<string, string>}  form field → message; empty when valid
 */
export function validateEmployeeCreation(values, { labels, designations }) {
  const errors = {}
  const required = (key, label) => {
    if (!values[key].trim()) errors[key] = `Enter the ${label.toLowerCase()}.`
  }
  const maxLength = (key, label, max) => {
    if (!errors[key] && values[key].trim().length > max) errors[key] = `${label} can be at most ${max} characters.`
  }

  required('firstName', labels.firstName)
  required('lastName', labels.lastName)
  required('code', labels.code)
  required('email', labels.email)
  maxLength('firstName', labels.firstName, EMPLOYEE_LIMITS.name)
  maxLength('middleName', labels.middleName, EMPLOYEE_LIMITS.name)
  maxLength('lastName', labels.lastName, EMPLOYEE_LIMITS.name)
  maxLength('code', labels.code, EMPLOYEE_LIMITS.code)
  if (!errors.email && (values.email.trim().length > EMPLOYEE_LIMITS.email || !EMAIL_PATTERN.test(values.email.trim()))) {
    errors.email = 'Enter a valid email address, like name@company.com.'
  }

  if (!values.departmentId) errors.departmentId = `Choose a ${labels.department.toLowerCase()}.`
  if (!values.designationId) errors.designationId = `Choose a ${labels.designation.toLowerCase()}.`
  else if (values.departmentId) {
    const designation = designations.find((item) => item.id === values.designationId)
    if (designation && !isDesignationCompatible(designation, values.departmentId)) {
      errors.designationId = `This ${labels.designation.toLowerCase()} belongs to a different ${labels.department.toLowerCase()}.`
    }
  }

  const password = values.password
  if (!password) errors.password = 'Enter an initial password.'
  else {
    const problem = passwordProblem(password, { email: values.email, code: values.code })
    if (problem) errors.password = problem
  }

  return errors
}
