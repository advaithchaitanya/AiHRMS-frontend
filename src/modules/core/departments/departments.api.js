/**
 * Purpose: Department list, create and update requests (docs/API_CONTRACT.md §4), normalized to
 * { id, name, description, parent, head }.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/departments), so DEPARTMENTS_AVAILABLE is true.
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'
import { normalizeEmployeeReference } from '../../../shared/domain/employee/employeeLookup.api.js'

export const DEPARTMENTS_AVAILABLE = true

// department.name is varchar(255); description is unbounded text.
export const DEPARTMENT_LIMITS = Object.freeze({ name: 255 })

function normalizeDepartment(item) {
  return {
    id: item.id,
    name: item.name ?? '',
    description: item.description ?? '',
    parent: item.parent_department?.id ? { id: item.parent_department.id, name: item.parent_department.name ?? '' } : null,
    head: normalizeEmployeeReference(item.head_of_department),
  }
}

/**
 * GET /core/departments?search=&page=&page_size= → { items, total }
 * Search matches name and description on the server.
 */
export async function listDepartments({ search = '', page = 1, pageSize = 100 } = {}, signal) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Departments')
  const data = await http.get(`/core/departments${toQueryString({ search, page, page_size: pageSize })}`, { signal })
  return { items: (data?.items ?? []).map(normalizeDepartment), total: Number(data?.total ?? 0) }
}

/** @param {{ name: string, description: string|null, parentId: string|null, headId?: string|null }} values */
function toPayload(values) {
  const payload = { name: values.name, description: values.description, parent_department_id: values.parentId }
  if (values.headId !== undefined) payload.head_of_department_id = values.headId
  return payload
}

/** POST /core/departments — 201 with the department; 400 VALIDATION_ERROR; 409 CONFLICT (name taken). */
export async function createDepartment(values) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Adding departments')
  return normalizeDepartment(await http.post('/core/departments', toPayload(values)))
}

/** PATCH /core/departments/:id — 200 with the department; 400 VALIDATION_ERROR (incl. hierarchy cycle); 404; 409 CONFLICT. */
export async function updateDepartment(id, values) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Editing departments')
  return normalizeDepartment(await http.patch(`/core/departments/${encodeURIComponent(id)}`, toPayload(values)))
}
