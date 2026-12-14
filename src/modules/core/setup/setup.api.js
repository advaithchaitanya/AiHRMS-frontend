/**
 * Purpose: Adapter for the tenant's organization-setup state (docs/API_CONTRACT.md §7): which of
 * the four setup tasks are reviewed and whether setup is complete. Completion is per tenant.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/setup, stored per tenant), so SETUP_AVAILABLE is true.
 */
import { ApiError, ERROR_CODES, endpointUnavailable } from '../../../shared/api/apiError.js'
import { http } from '../../../shared/api/httpClient.js'

export const SETUP_AVAILABLE = true

/** The four setup tasks. Their keys are part of the API contract. */
export const SETUP_TASKS = Object.freeze(['departments', 'designations', 'employee_fields', 'collection_fields'])

/** GET /core/setup → { completed_at: string|null, tasks: [{ key, reviewed_at: string|null }] } */
export async function getSetupStatus(signal) {
  if (!SETUP_AVAILABLE) return endpointUnavailable('Setup progress')
  const data = await http.get('/core/setup', { signal })
  if (!Array.isArray(data?.tasks)) {
    throw new ApiError({ status: 200, code: ERROR_CODES.MALFORMED_RESPONSE, message: 'The setup response is missing its task list.' })
  }
  const reviewed = new Set(data.tasks.filter((task) => task?.reviewed_at).map((task) => task.key))
  return {
    completed: Boolean(data.completed_at),
    reviewed: Object.fromEntries(SETUP_TASKS.map((key) => [key, reviewed.has(key)])),
    reviewedCount: SETUP_TASKS.filter((key) => reviewed.has(key)).length,
  }
}

/** PATCH /core/setup/tasks/:task { reviewed: true } — 200 with the updated status. */
export async function markTaskReviewed(taskKey) {
  if (!SETUP_AVAILABLE) return endpointUnavailable('Setup progress')
  return http.patch(`/core/setup/tasks/${encodeURIComponent(taskKey)}`, { reviewed: true })
}

/** POST /core/setup/complete — 200 with the updated status, 409 SETUP_INCOMPLETE. */
export async function completeSetup() {
  if (!SETUP_AVAILABLE) return endpointUnavailable('Finishing setup')
  return http.post('/core/setup/complete')
}
