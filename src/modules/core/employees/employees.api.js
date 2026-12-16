/**
 * Purpose: Employee requests (docs/API_CONTRACT.md §9–§10): server-side directory search (full name
 * or code, sorted and paginated on the backend), basic employee creation, and the employee profile
 * read (identity, raw values keyed by field definition id, collection records).
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/employees/search, POST /core/employees,
 * GET /core/employees/{id}), so every *_AVAILABLE flag is true. The initial password goes
 * straight into the request body; it is never stored, logged or returned.
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http } from '../../../shared/api/httpClient.js'
import { normalizeEmployeeReference } from '../../../shared/domain/employee/employeeLookup.api.js'

export const DIRECTORY_AVAILABLE = true
export const EMPLOYEE_CREATION_AVAILABLE = true
export const PROFILE_AVAILABLE = true

export const DIRECTORY_PAGE_SIZE = 25

/**
 * Column limits from 0002_v1_schema.sql (names varchar(100), code varchar(100), office_email
 * varchar(254)). Password rules: shared/domain/employee/passwordRules.js.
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
  }
}

/**
 * POST /core/employees/search
 * body { search, sort: { field, direction }, page, page_size } → { items, total, page, page_size }
 */
export async function searchEmployees({ search = '', page = 1, pageSize = DIRECTORY_PAGE_SIZE } = {}, signal) {
  if (!DIRECTORY_AVAILABLE) return endpointUnavailable('The employee directory')
  const data = await http.post('/core/employees/search', { search, sort: { field: 'name', direction: 'asc' }, page, page_size: pageSize }, { signal })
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
