/**
 * Purpose: Every Core route path and ID-based URL builder, so pages, navigation and links never
 * hand-write URLs.
 */
const SETUP = '/setup'
const EMPLOYEE_CONFIGURATION = `${SETUP}/employee-configuration`

export const CORE_PATHS = Object.freeze({
  setup: SETUP,
  organization: `${SETUP}/organization`,
  departments: `${SETUP}/departments`,
  designations: `${SETUP}/designations`,
  employeeConfiguration: EMPLOYEE_CONFIGURATION,
  employeeFields: `${EMPLOYEE_CONFIGURATION}/employee-fields`,
  collectionFields: `${EMPLOYEE_CONFIGURATION}/collection-fields`,
  auditLog: `${SETUP}/audit-log`,
  apiTokens: `${SETUP}/api-tokens`,
  employees: '/employees',
  /** Route pattern only; build links with employeeProfilePath(). */
  employeeProfile: '/employees/:employeeId',
})

/** @param {string} employeeId */
export const employeeProfilePath = (employeeId) => `${CORE_PATHS.employees}/${encodeURIComponent(employeeId)}`
