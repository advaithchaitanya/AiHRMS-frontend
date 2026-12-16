/**
 * Purpose: Designation requests (docs/API_CONTRACT.md §4), normalized to
 * { id, name, description, department, archivedAt, archivedBy }. A designation is a job title, not an access role.
 *
 * BACKEND STATUS: served by nxt_hrms_backend, so DESIGNATIONS_AVAILABLE is true. Listing, creating and
 * editing use the portal routes (/core/designations, snake_case); the archive uses the general routes
 * (/designations, camelCase in { data }).
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'

export const DESIGNATIONS_AVAILABLE = true

export const DESIGNATION_LIMITS = Object.freeze({ name: 255, description: 2000 })
const PAGE_SIZE = 25

const at = (id, action) => `/designations/${encodeURIComponent(id)}${action}`

// Both kinds of route use the same names here; /core never sends the archive part.
function normalizeDesignation(item) {
  return {
    id: item.id,
    name: item.name ?? '',
    description: item.description ?? '',
    department: item.department?.id ? { id: item.department.id, name: item.department.name ?? '' } : null,
    archivedAt: item.archivedAt ?? null,
    archivedBy: item.archivedBy?.name ?? null,
  }
}

/** GET /core/designations?search=&page=&page_size= → active designations { items, total, pageSize } */
export async function listDesignations({ search = '', page = 1, pageSize = PAGE_SIZE } = {}, signal) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Designations')
  const data = await http.get(`/core/designations${toQueryString({ search, page, page_size: pageSize })}`, { signal })
  return { items: (data?.items ?? []).map(normalizeDesignation), total: Number(data?.total ?? 0), pageSize }
}

/** GET /designations?archived=true&q=&page=&pageSize= → archived designations, in the same shape. */
export async function listArchivedDesignations({ search = '', page = 1, pageSize = PAGE_SIZE } = {}, signal) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Archived designations')
  const { data, meta } = await http.get(`/designations${toQueryString({ archived: true, q: search, page, pageSize })}`, { signal })
  return { items: data.map(normalizeDesignation), total: meta.total, pageSize }
}

const WIRE_KEYS = { name: 'name', description: 'description', departmentId: 'department_id' }

/** @param {{ name?: string, description?: string|null, departmentId?: string|null }} values  a key left out isn't sent */
const toPayload = (values) => Object.fromEntries(Object.entries(values).map(([key, value]) => [WIRE_KEYS[key], value]))

/** POST /core/designations — 201; 400 VALIDATION_ERROR; 409 CONFLICT (name taken). */
export async function createDesignation(values) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Adding designations')
  return normalizeDesignation(await http.post('/core/designations', toPayload(values)))
}

/**
 * PATCH /core/designations/:id with only the changed values — 200; 400 VALIDATION_ERROR; 404; 409 CONFLICT
 * (name taken, or archived meanwhile).
 */
export async function updateDesignation(id, changes) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Editing designations')
  return normalizeDesignation(await http.patch(`/core/designations/${encodeURIComponent(id)}`, toPayload(changes)))
}

/**
 * POST /designations/:id/archive?preview=true — changes nothing. Tells whether it is already archived and
 * which active employees have it: { alreadyArchived, dependants: { employees } }.
 */
export async function previewDesignationArchive(id, signal) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Archiving designations')
  const { data } = await http.post(at(id, '/archive?preview=true'), {}, { signal })
  const employees = data.blockers.find((blocker) => blocker.code === 'HAS_ACTIVE_DEPENDANTS')?.details?.employees
  return {
    alreadyArchived: data.blockers.some((blocker) => blocker.code === 'ALREADY_ARCHIVED'),
    dependants: { employees: { total: employees?.total ?? 0, names: (employees?.items ?? []).map((item) => `${item.name} · ${item.code}`) } },
  }
}

/**
 * POST /designations/:id/archive. employees: the designation they move to, or null to leave them without one;
 * left out when nobody has it. 409 HAS_ACTIVE_DEPENDANTS, ALREADY_ARCHIVED, ARCHIVED_REFERENCE; 400 for an
 * unknown target.
 */
export async function archiveDesignation(id, { employees }) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Archiving designations')
  await http.post(at(id, '/archive'), { reassignEmployeesTo: employees })
}

/** POST /designations/:id/restore; 409 NOT_ARCHIVED, NAME_TAKEN. */
export async function restoreDesignation(id) {
  if (!DESIGNATIONS_AVAILABLE) return endpointUnavailable('Restoring designations')
  await http.post(at(id, '/restore'))
}
