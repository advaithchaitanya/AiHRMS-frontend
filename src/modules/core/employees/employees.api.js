/**
 * Purpose: Employee requests (docs/API_CONTRACT.md §9–§10): server-side directory search (full name
 * or code, sorted and paginated on the backend), creation, the profile read (identity, raw values keyed
 * by field definition id, collection records), editing, status changes and password resets.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/employees..., and the general API's
 * /employees/{id}/status), so every *_AVAILABLE flag is true. Passwords only pass through: they are
 * never stored or logged here.
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'
import { normalizeEmployeeReference } from '../../../shared/domain/employee/employeeLookup.api.js'
import { isPhoto } from '../../../shared/domain/fields/utils/fileRules.js'

export const DIRECTORY_AVAILABLE = true
export const EMPLOYEE_CREATION_AVAILABLE = true
export const PROFILE_AVAILABLE = true
export const EMPLOYEE_EDITING_AVAILABLE = true

export const DIRECTORY_PAGE_SIZE = 25

/**
 * Column limits from 0002_v1_schema.sql (names varchar(100), code varchar(100), office_email
 * varchar(254)). What names and codes may hold: shared/domain/employee/employeeRules.js; passwords: passwordRules.js.
 */
export const EMPLOYEE_LIMITS = Object.freeze({ name: 100, code: 100, email: 254 })

const ref = (item) => (item?.id ? { id: item.id, name: item.name ?? '' } : null)

function normalizeRow(item) {
  const person = normalizeEmployeeReference(item)
  if (!person) return null
  return {
    ...person,
    photoUrl: item.photo_url ?? null,
    employmentStatus: item.employment_status ?? null,
    department: item.department?.name ?? null,
    designation: item.designation?.name ?? null,
    values: item.values ?? {},
  }
}

/**
 * POST /core/employees/search
 * body { search, filters?, columns?, sort: { field: 'name'|'employee_code', direction: 'asc'|'desc' }, page, page_size } → { items, total, page, page_size }
 * filters: from toSearchFilters() (directory/filters.js). 400 on `filters...` when a field or option is gone.
 * columns: field ids whose values each row should have in `values` (no key: no value). 400 on `columns...` when a field is gone.
 */
export async function searchEmployees({ search = '', filters, columns = [], sort = { field: 'name', direction: 'asc' }, page = 1, pageSize = DIRECTORY_PAGE_SIZE } = {}, signal) {
  if (!DIRECTORY_AVAILABLE) return endpointUnavailable('The employee directory')
  const data = await http.post('/core/employees/search', { search, filters, columns: columns.length ? columns : undefined, sort, page, page_size: pageSize }, { signal })
  return {
    items: (data?.items ?? []).map(normalizeRow).filter(Boolean),
    total: Number(data?.total ?? 0),
    page: Number(data?.page ?? page),
    pageSize: Number(data?.page_size ?? pageSize),
  }
}

/**
 * POST /core/employees — creates the employee and its login credentials in one transaction.
 * 201 with a directory row; 400 VALIDATION_ERROR (details.fields); 403; 409 CONFLICT
 * (employee_code or office_email taken); 409 SETUP_INCOMPLETE.
 * @param {{ firstName: string, middleName: string|null, lastName: string, code: string, email: string,
 *           departmentId: string, designationId: string, password: string }} values
 */
export async function createEmployee(values) {
  if (!EMPLOYEE_CREATION_AVAILABLE) return endpointUnavailable('Adding employees')
  const data = await http.post('/core/employees', {
    first_name: values.firstName,
    middle_name: values.middleName,
    last_name: values.lastName,
    employee_code: values.code,
    office_email: values.email,
    department_id: values.departmentId,
    designation_id: values.designationId,
    password: values.password,
  })
  return normalizeRow(data)
}

/** Maps server field names in details.fields to the creation form's field names. */
export const CREATION_FIELD_MAP = Object.freeze({
  first_name: 'firstName',
  middle_name: 'middleName',
  last_name: 'lastName',
  employee_code: 'code',
  office_email: 'email',
  department_id: 'departmentId',
  designation_id: 'designationId',
  password: 'password',
})

/**
 * GET /core/employees/:id → identity, `values` keyed by field definition id (only authorized fields;
 * missing key = not provided) and `collections: [{ category_id, records: [{ id, revision, values }] }]`.
 * Every edit sends back the `revision` (employee or record) it started from.
 */
export async function getEmployeeProfile(employeeId, signal) {
  if (!PROFILE_AVAILABLE) return endpointUnavailable('Employee profiles')
  const data = await http.get(`/core/employees/${encodeURIComponent(employeeId)}`, { signal })
  const person = normalizeEmployeeReference(data)
  return {
    ...person,
    revision: data.revision ?? null,
    employmentStatus: data.employment_status ?? null,
    email: data.office_email ?? '',
    photoUrl: data.photo_url ?? null,
    department: ref(data.department),
    designation: ref(data.designation),
    manager: normalizeEmployeeReference(data.manager),
    values: data.values && typeof data.values === 'object' ? data.values : {},
    collections: Object.fromEntries(
      (Array.isArray(data.collections) ? data.collections : []).map((category) => [
        category.category_id,
        (category.records ?? []).filter((record) => record?.id).map((record) => ({ id: record.id, revision: record.revision ?? null, values: record.values ?? {} })),
      ]),
    ),
  }
}

/** The path of a file of an employee field, or of the photo, for FieldValueRenderer. */
export const employeeFilePath = (employeeId) => (field, file) => {
  const employee = `/core/employees/${encodeURIComponent(employeeId)}`
  return isPhoto(field) ? `${employee}/photo` : `${employee}/files/${encodeURIComponent(field.id)}/${encodeURIComponent(file.id)}`
}

/**
 * PATCH /core/employees/:id with only what changed, plus the revision the edit started from.
 * 400 VALIDATION_ERROR (details.fields by column or field id); 409 CONFLICT when the employee, or the
 * definition of a field that is sent, changed meanwhile. Nothing is saved then.
 * @param {{ id: string, revision: string }} employee
 * @param {{ standard: Record<string, unknown>, values: Record<string, unknown>, versions: Record<string, number> }} changes
 *   standard: by column. values: custom fields by id, with the version of each in versions. null clears.
 *   A File among them is uploaded with the save; a stored file left out of its field's list is deleted for good.
 */
export async function updateEmployee(employee, { standard, values, versions }) {
  if (!EMPLOYEE_EDITING_AVAILABLE) return endpointUnavailable('Editing employees')
  await http.patch(`/core/employees/${encodeURIComponent(employee.id)}`, {
    revision: employee.revision,
    ...standard,
    ...(Object.keys(values).length > 0 && { values, field_versions: versions }),
  })
}

const statusPath = (employeeId, preview) => `/employees/${encodeURIComponent(employeeId)}/status${toQueryString({ preview })}`

/**
 * POST /employees/:id/status?preview=true { status }, which changes nothing
 * → { status, blockers: [{ code, message, details }], sessions, apiTokens }: what stops it, and what would end.
 */
export async function previewStatusChange(employeeId, status, signal) {
  if (!EMPLOYEE_EDITING_AVAILABLE) return endpointUnavailable('Changing the status')
  const { data } = await http.post(statusPath(employeeId, true), { status }, { signal })
  return { status, blockers: data.blockers, sessions: data.effects.sessionsToRevoke, apiTokens: data.effects.apiTokensToRevoke }
}

/** POST /employees/:id/status { status }; 409 with the first blocker of the preview. */
export async function changeEmployeeStatus(employeeId, status) {
  if (!EMPLOYEE_EDITING_AVAILABLE) return endpointUnavailable('Changing the status')
  await http.post(statusPath(employeeId), { status })
}

/**
 * POST /core/employees/:id/reset-password → the temporary password. It is in this answer only, so it must be
 * shown once and then dropped. Ends all of the employee's sessions and API tokens. 409: own account, not active.
 * @returns {Promise<string>}
 */
export async function resetEmployeePassword(employeeId) {
  if (!EMPLOYEE_EDITING_AVAILABLE) return endpointUnavailable('Resetting passwords')
  const data = await http.post(`/core/employees/${encodeURIComponent(employeeId)}/reset-password`)
  return data.temporary_password
}
