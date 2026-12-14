/**
 * Purpose: Adapter for tenant branding (docs/API_CONTRACT.md §8): reading the logo and banner and,
 * later, replacing or removing them.
 *
 * BACKEND STATUS: no branding endpoint or storage exists, and persisting branding needs a schema
 * addition that is not approved yet. BRANDING_AVAILABLE stays false, so Home shows the neutral
 * placeholder and the Edit branding action stays disabled. No image is ever saved locally.
 */
import { endpointUnavailable } from '../../shared/api/apiError.js'
import { http } from '../../shared/api/httpClient.js'

export const BRANDING_AVAILABLE = false

/** GET /tenant/branding → { logo_url: string|null, banner_url: string|null } */
export async function getBranding(signal) {
  if (!BRANDING_AVAILABLE) return endpointUnavailable('Company branding')
  const data = await http.get('/tenant/branding', { signal })
  return { logoUrl: data?.logo_url ?? null, bannerUrl: data?.banner_url ?? null }
}
