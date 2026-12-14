/**
 * Purpose: Designation list, create and update requests (docs/API_CONTRACT.md §4), normalized to
 * { id, name, description, department }. A designation is a job title, not an access role.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/designations, with the optional department link from
 * migration 0005), so DESIGNATIONS_AVAILABLE is true.
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'

export const DESIGNATIONS_AVAILABLE = true

// designation.name is varchar(255); description is unbounded text.
export const DESIGNATION_LIMITS = Object.freeze({ name: 255 })

function normalizeDesignation(item) {
  return {
    id: item.id,
    name: item.name ?? '',
    description: item.description ?? '',
    department: item.department?.id ? { id: item.department.id, name: item.department.name ?? '' } : null,
  }
}

/** GET /core/designations?search=&page=&page_size= → { items, total } */
export async function listDesignations({ search = '', page = 1, pageSize = 100 } = {}, signal) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Designations')
  const data = await http.get(`/core/designations${toQueryString({ search, page, page_size: pageSize })}`, { signal })
  return { items: (data?.items ?? []).map(normalizeDesignation), total: Number(data?.total ?? 0) }
}

/** @param {{ name: string, description: string|null, departmentId: string|null }} values */
const toPayload = (values) => ({ name: values.name, description: values.description, department_id: values.departmentId })

/** POST /core/designations — 201; 400 VALIDATION_ERROR; 409 CONFLICT (name taken). */
export async function createDesignation(values) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Adding designations')
  return normalizeDesignation(await http.post('/core/designations', toPayload(values)))
}

/** PATCH /core/designations/:id — 200; 400 VALIDATION_ERROR; 404; 409 CONFLICT. */
export async function updateDesignation(id, values) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Editing designations')
  return normalizeDesignation(await http.patch(`/core/designations/${encodeURIComponent(id)}`, toPayload(values)))
}
