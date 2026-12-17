/**
 * Purpose: Department requests (docs/API_CONTRACT.md §4), normalized to
 * { id, name, description, parent, head, archivedAt, archivedBy }.
 *
 * BACKEND STATUS: served by nxt_hrms_backend, so DEPARTMENTS_AVAILABLE is true. Listing, creating and
 * editing use the portal routes (/core/departments, snake_case); the archive, the tree and a single
 * department use the general routes (/departments, camelCase in { data }).
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'
import { normalizeEmployeeReference } from '../../../shared/domain/employee/employeeLookup.api.js'

export const DEPARTMENTS_AVAILABLE = true

export const DEPARTMENT_LIMITS = Object.freeze({ name: 255, description: 2000 })
const PAGE_SIZE = 25

const at = (id, action = '') => `/departments/${encodeURIComponent(id)}${action}`
const namedReference = (item) => (item?.id ? { id: item.id, name: item.name ?? '' } : null)

function normalizeDepartment(item) {
  return {
    id: item.id,
    name: item.name ?? '',
    description: item.description ?? '',
    parent: namedReference(item.parent_department),
    head: normalizeEmployeeReference(item.head_of_department),
    archivedAt: null,
    archivedBy: null,
  }
}

// The general routes give a person as { id, code, name } with first and last name in one string.
const personReference = (item) => (item?.id ? { id: item.id, firstName: item.name ?? '', middleName: '', lastName: '', code: item.code ?? '' } : null)

function normalizeGeneralDepartment(item) {
  return {
    id: item.id,
    name: item.name ?? '',
    description: item.description ?? '',
    parent: namedReference(item.parentDepartment),
    head: personReference(item.headOfDepartment),
    archivedAt: item.archivedAt ?? null,
    archivedBy: item.archivedBy?.name ?? null,
  }
}

/**
 * GET /core/departments?search=&page=&page_size= → active departments { items, total, pageSize }
 * Search matches name and description on the server.
 */
export async function listDepartments({ search = '', page = 1, pageSize = PAGE_SIZE } = {}, signal) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Departments')
  const data = await http.get(`/core/departments${toQueryString({ search, page, page_size: pageSize })}`, { signal })
  return { items: (data?.items ?? []).map(normalizeDepartment), total: Number(data?.total ?? 0), pageSize }
}

/** GET /departments?archived=true&q=&page=&pageSize= → archived departments, in the same shape. */
export async function listArchivedDepartments({ search = '', page = 1, pageSize = PAGE_SIZE } = {}, signal) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Archived departments')
  const { data, meta } = await http.get(`/departments${toQueryString({ archived: true, q: search, page, pageSize })}`, { signal })
  return { items: data.map(normalizeGeneralDepartment), total: meta.total, pageSize }
}

/** GET /departments/tree → every active department, by name: { id, name, parentId }[] */
export async function getDepartmentTree(signal) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Department tree')
  const { data } = await http.get('/departments/tree', { signal })
  return data.map((item) => ({ id: item.id, name: item.name, parentId: item.parentDepartmentId ?? null }))
}

/** GET /departments/:id → one department; 404. */
export async function getDepartment(id, signal) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Department details')
  const { data } = await http.get(at(id), { signal })
  return normalizeGeneralDepartment(data)
}

const WIRE_KEYS = { name: 'name', description: 'description', parentId: 'parent_department_id', headId: 'head_of_department_id' }

/** @param {{ name?: string, description?: string|null, parentId?: string|null, headId?: string|null }} values  a key left out isn't sent */
const toPayload = (values) => Object.fromEntries(Object.entries(values).map(([key, value]) => [WIRE_KEYS[key], value]))

/** POST /core/departments — 201 with the department; 400 VALIDATION_ERROR; 409 CONFLICT (name taken). */
export async function createDepartment(values) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Adding departments')
  return normalizeDepartment(await http.post('/core/departments', toPayload(values)))
}

/**
 * PATCH /core/departments/:id with only the changed values — 200 with the department; 400 VALIDATION_ERROR
 * (incl. hierarchy cycle, archived parent, head not active); 404; 409 CONFLICT (name taken, or archived meanwhile).
 */
export async function updateDepartment(id, changes) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Editing departments')
  return normalizeDepartment(await http.patch(`/core/departments/${encodeURIComponent(id)}`, toPayload(changes)))
}

/**
 * POST /departments/:id/archive?preview=true — changes nothing. Tells whether it is already archived and
 * what still depends on it: { alreadyArchived, dependants: { childDepartments, employees } }.
 */
export async function previewDepartmentArchive(id, signal) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Archiving departments')
  const { data } = await http.post(at(id, '/archive?preview=true'), {}, { signal })
  const details = data.blockers.find((blocker) => blocker.code === 'HAS_ACTIVE_DEPENDANTS')?.details ?? {}
  return {
    alreadyArchived: data.blockers.some((blocker) => blocker.code === 'ALREADY_ARCHIVED'),
    dependants: {
      childDepartments: { total: details.childDepartments?.total ?? 0, names: (details.childDepartments?.items ?? []).map((item) => item.name) },
      employees: { total: details.employees?.total ?? 0, names: (details.employees?.items ?? []).map((item) => `${item.name} · ${item.code}`) },
    },
  }
}

/**
 * POST /departments/:id/archive. moves: a target id, or null to detach, for each kind that has dependants.
 * 409 HAS_ACTIVE_DEPENDANTS, ALREADY_ARCHIVED, ARCHIVED_REFERENCE, DEPARTMENT_CYCLE; 400 for an unknown target.
 * @param {{ childDepartments?: string|null, employees?: string|null }} moves
 */
export async function archiveDepartment(id, { childDepartments, employees }) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Archiving departments')
  // JSON leaves undefined keys out, and a key left out means "nothing to move".
  await http.post(at(id, '/archive'), { reassignChildDepartmentsTo: childDepartments, reassignEmployeesTo: employees })
}

/** POST /departments/:id/restore → { headCleared: name|null }; 409 NOT_ARCHIVED, NAME_TAKEN, ARCHIVED_REFERENCE. */
export async function restoreDepartment(id) {
  if (!DEPARTMENTS_AVAILABLE) return endpointUnavailable('Restoring departments')
  const { data } = await http.post(at(id, '/restore'))
  return { headCleared: data.headCleared?.name ?? null }
}
