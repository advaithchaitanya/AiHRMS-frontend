/**
 * Purpose: Requests for the administrator's own API tokens (docs/API_CONTRACT.md §11). They are read-only
 * and work for AI clients on the backend's /mcp address only, never in this portal.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/api-tokens, general API in { data }).
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'

export const API_TOKENS_AVAILABLE = true
export const TOKEN_NAME_MAX = 100
const PAGE_SIZE = 25

/** @returns {'active'|'expired'|'revoked'} */
function statusOf(token) {
  if (token.revokedAt) return 'revoked'
  return new Date(token.expiresAt) <= new Date() ? 'expired' : 'active'
}

/** GET /api-tokens?includeRevoked=&page=&pageSize= → { items, total, pageSize }, newest first. Never holds the token itself. */
export async function listApiTokens({ includeRevoked = false, page = 1, pageSize = PAGE_SIZE } = {}, signal) {
  if (!API_TOKENS_AVAILABLE) return endpointUnavailable('API tokens')
  const { data, meta } = await http.get(`/api-tokens${toQueryString({ includeRevoked, page, pageSize })}`, { signal })
  return { items: data.map((token) => ({ ...token, status: statusOf(token) })), total: meta.total, pageSize }
}

/**
 * POST /api-tokens { name, scopes: ["read"], expiresInDays } → the token itself. It is in this answer only, so it
 * must be shown once and then dropped.
 * @returns {Promise<string>}
 */
export async function createApiToken({ name, expiresInDays }) {
  if (!API_TOKENS_AVAILABLE) return endpointUnavailable('Adding API tokens')
  const { data } = await http.post('/api-tokens', { name, scopes: ['read'], expiresInDays })
  return data.token
}

/** POST /api-tokens/:id/revoke. Works at once and for good; revoking it twice is fine. */
export async function revokeApiToken(id) {
  if (!API_TOKENS_AVAILABLE) return endpointUnavailable('Revoking API tokens')
  await http.post(`/api-tokens/${encodeURIComponent(id)}/revoke`)
}
