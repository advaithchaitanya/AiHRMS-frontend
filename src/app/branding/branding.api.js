/**
 * Purpose: Adapter for the company's logo and banner (docs/API_CONTRACT.md §8): reading, replacing and
 * removing them. The backend keeps the images; nothing is saved in the browser.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (GET and PATCH /tenant/branding), so BRANDING_AVAILABLE is true.
 */
import { endpointUnavailable } from '../../shared/api/apiError.js'
import { http } from '../../shared/api/httpClient.js'

export const BRANDING_AVAILABLE = true

/** @returns {Promise<{ logoUrl: string|null, bannerUrl: string|null, revision: string }>} */
export async function getBranding(signal) {
  if (!BRANDING_AVAILABLE) return endpointUnavailable('Company branding')
  const data = await http.get('/tenant/branding', { signal })
  return { logoUrl: data.logo_url, bannerUrl: data.banner_url, revision: data.revision }
}

/**
 * @param {string} revision  from the branding as it was read; 409 when it changed since
 * @param {{ logo?: File|null, banner?: File|null }} changes  null removes; one left out stays. The old image
 *   is deleted for good.
 */
export async function saveBranding(revision, changes) {
  if (!BRANDING_AVAILABLE) return endpointUnavailable('Saving the company branding')
  await http.patch('/tenant/branding', { revision, ...changes })
}
