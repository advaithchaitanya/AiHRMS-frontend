/**
 * Purpose: Reads the signed-in company's details (docs/API_CONTRACT.md §4). Read-only: the backend has no
 * way to change them yet.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (GET /organisation), so ORGANIZATION_AVAILABLE is true.
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http } from '../../../shared/api/httpClient.js'

export const ORGANIZATION_AVAILABLE = true

/** @returns {Promise<{ name: string, code: string, active: boolean, createdAt: string }>} */
export async function getOrganization(signal) {
  if (!ORGANIZATION_AVAILABLE) return endpointUnavailable('Organization details')
  const { data } = await http.get('/organisation', { signal })
  return { name: data.name, code: data.code, active: data.status === 'ACTIVE', createdAt: data.createdAt }
}
