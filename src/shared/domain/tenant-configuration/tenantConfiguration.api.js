/**
 * Purpose: Reads the signed-in tenant's field metadata: standard and custom employee fields,
 * collection categories and their fields, options, upload rules and remaining capacity
 * (docs/API_CONTRACT.md §6). Shared so Core and a future Onboarding module read the same
 * definitions.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/configuration); CONFIGURATION_AVAILABLE is true.
 */
import { endpointUnavailable } from '../../api/apiError.js'
import { http } from '../../api/httpClient.js'
import { normalizeConfiguration } from './configurationNormalizer.js'

export const CONFIGURATION_AVAILABLE = true

/** GET /core/configuration */
export async function getTenantConfiguration(signal) {
  if (!CONFIGURATION_AVAILABLE) return endpointUnavailable('Employee configuration')
  return normalizeConfiguration(await http.get('/core/configuration', { signal }))
}
