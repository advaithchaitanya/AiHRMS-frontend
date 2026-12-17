/**
 * Purpose: Client-side checks for the Add employee form (required fields, lengths, names, code, email format,
 * password rules). Only designations that fit the department are offered (PlacementFields). The backend repeats every check and
 * also enforces uniqueness, which the browser cannot know.
 */
import { codeProblem, nameProblem } from '../../../../shared/domain/employee/employeeRules.js'
import { passwordProblem } from '../../../../shared/domain/employee/passwordRules.js'
import { EMPLOYEE_LIMITS } from '../employees.api.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * @param {{ firstName: string, middleName: string, lastName: string, code: string, email: string,
 *           departmentId: string, designationId: string, password: string }} values  raw form values
 * @param {{ labels: Record<string, string> }} context
 * @returns {Record<string, string>}  form field → message; empty when valid
 */
export function validateEmployeeCreation(values, { labels }) {
  const errors = {}
  const required = (key, label) => {
    if (!values[key].trim()) errors[key] = `Enter the ${label.toLowerCase()}.`
  }
  const maxLength = (key, label, max) => {
    if (!errors[key] && values[key].trim().length > max) errors[key] = `${label} can be at most ${max} characters.`
  }
  const follows = (key, problem) => {
    const text = values[key].trim()
    if (!errors[key] && text && problem(text)) errors[key] = problem(text)
  }

  required('firstName', labels.firstName)
  required('lastName', labels.lastName)
  required('code', labels.code)
  required('email', labels.email)
  maxLength('firstName', labels.firstName, EMPLOYEE_LIMITS.name)
  maxLength('middleName', labels.middleName, EMPLOYEE_LIMITS.name)
  maxLength('lastName', labels.lastName, EMPLOYEE_LIMITS.name)
  maxLength('code', labels.code, EMPLOYEE_LIMITS.code)
  for (const key of ['firstName', 'middleName', 'lastName']) follows(key, nameProblem)
  follows('code', codeProblem)
  if (!errors.email && (values.email.trim().length > EMPLOYEE_LIMITS.email || !EMAIL_PATTERN.test(values.email.trim()))) {
    errors.email = 'Enter a valid email address, like name@company.com.'
  }

  if (!values.departmentId) errors.departmentId = `Choose a ${labels.department.toLowerCase()}.`
  if (!values.designationId) errors.designationId = `Choose a ${labels.designation.toLowerCase()}.`

  const password = values.password
  if (!password) errors.password = 'Enter an initial password.'
  else {
    const problem = passwordProblem(password, { email: values.email, code: values.code })
    if (problem) errors.password = problem
  }

  return errors
}
