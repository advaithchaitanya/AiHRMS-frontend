/**
 * Purpose: Reads the signed-in company's details and changes its name (docs/API_CONTRACT.md §4).
 *
 * BACKEND STATUS: served by nxt_hrms_backend (GET and PATCH /organisation), so ORGANIZATION_AVAILABLE is true.
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http } from '../../../shared/api/httpClient.js'

export const ORGANIZATION_AVAILABLE = true
export const ORGANIZATION_NAME_MAX = 255

/** @returns {Promise<{ name: string, code: string, active: boolean, createdAt: string, revision: string }>} */
export async function getOrganization(signal) {
  if (!ORGANIZATION_AVAILABLE) return endpointUnavailable('Organization details')
  const { data } = await http.get('/organisation', { signal })
  return { name: data.name, code: data.code, active: data.status === 'ACTIVE', createdAt: data.createdAt, revision: data.revision }
}

/**
 * PATCH /organisation { revision, name }. 409: the organization or its branding changed since `revision` was read.
 * @param {{ revision: string, name: string }} changes
 */
export async function updateOrganization({ revision, name }) {
  if (!ORGANIZATION_AVAILABLE) return endpointUnavailable('Editing the organization')
  try {
    await http.patch('/organisation', { revision, name })
  } catch (error) {
    if (error?.status === 409) error.message = "Your organization's name, logo or banner was changed by someone else."
    throw error
  }
}
