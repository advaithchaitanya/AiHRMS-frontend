/**
 * Purpose: Read-only department and designation lookups shared by every screen that picks them
 * (parent department, designation's department, employee creation, future Onboarding forms), plus
 * the designation-department compatibility rule. docs/API_CONTRACT.md §4.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/lookups/...); the *_LOOKUP_AVAILABLE flags are true.
 */
import { endpointUnavailable } from '../../api/apiError.js'
import { http } from '../../api/httpClient.js'

export const DEPARTMENT_LOOKUP_AVAILABLE = true

/**
 * GET /core/lookups/departments → { items: [{ id, name, parent_department_id }] }
 * Returns every department of the signed-in tenant (bounded by the backend), sorted by name.
 * @returns {Promise<{ id: string, name: string, parentId: string|null }[]>}
 */
export async function lookupDepartments(signal) {
  if (!DEPARTMENT_LOOKUP_AVAILABLE) return endpointUnavailable('Department list')
  const data = await http.get('/core/lookups/departments', { signal })
  return (data?.items ?? []).map((item) => ({ id: item.id, name: item.name, parentId: item.parent_department_id ?? null }))
}

export const DESIGNATION_LOOKUP_AVAILABLE = true

/**
 * GET /core/lookups/designations → { items: [{ id, name, department_id }] }
 * `department_id` null means the designation is not tied to a department.
 * @returns {Promise<{ id: string, name: string, departmentId: string|null }[]>}
 */
export async function lookupDesignations(signal) {
  if (!DESIGNATION_LOOKUP_AVAILABLE) return endpointUnavailable('Designation list')
  const data = await http.get('/core/lookups/designations', { signal })
  return (data?.items ?? []).map((item) => ({ id: item.id, name: item.name, departmentId: item.department_id ?? null }))
}

/** True when the designation can be combined with the department (unassigned designations fit any). */
export const isDesignationCompatible = (designation, departmentId) => !designation?.departmentId || designation.departmentId === departmentId

/** Ids of `departmentId` and every department below it, used to prevent hierarchy cycles. */
export function collectDescendantIds(departments, departmentId) {
  const result = new Set([departmentId])
  let added = true
  while (added) {
    added = false
    for (const department of departments) {
      if (department.parentId && result.has(department.parentId) && !result.has(department.id)) {
        result.add(department.id)
        added = true
      }
    }
  }
  return result
}
