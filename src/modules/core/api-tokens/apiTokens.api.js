/**
 * Purpose: Requests for the administrator's own API tokens (docs/API_CONTRACT.md §11). They work for AI clients on
 * the backend's /mcp address only, never in this portal. Every token can read; a write scope lets it also change
 * something, once the backend offers that scope.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/api-tokens, general API in { data }).
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'

export const API_TOKENS_AVAILABLE = true
export const TOKEN_NAME_MAX = 100
const PAGE_SIZE = 25

/** What each scope allows, in the backend's order. Every token has read. */
export const TOKEN_SCOPES = [
  { value: 'read', label: 'Read' },
  { value: 'org:write', label: 'Change departments and designations' },
  { value: 'employee:write', label: "Change employees' department, designation and manager, and add employees" },
  { value: 'employee:status', label: "Change employees' status" },
  { value: 'fields:write', label: 'Change employee fields' },
  { value: 'collections:write', label: 'Change collection categories and fields' },
]

/** The write scopes the backend accepts for new tokens. Add one only when the backend offers it (with its tools). */
export const OFFERED_WRITE_SCOPES = ['org:write', 'fields:write', 'collections:write']

/** A short summary of a token's scopes for the list: "Read only", or "Read and change" plus what. */
export function describeScopes(scopes) {
  const writes = TOKEN_SCOPES.filter((scope) => scope.value !== 'read' && scopes.includes(scope.value))
  return writes.length === 0 ? 'Read only' : `Read and: ${writes.map((scope) => scope.label.toLowerCase()).join('; ')}`
}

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
 * POST /api-tokens { name, scopes: ["read", ...writeScopes], expiresInDays } → the token itself. It is in this answer
 * only, so it must be shown once and then dropped.
 * @param {{ name: string, writeScopes?: string[], expiresInDays: number }} token
 * @returns {Promise<string>}
 */
export async function createApiToken({ name, writeScopes = [], expiresInDays }) {
  if (!API_TOKENS_AVAILABLE) return endpointUnavailable('Adding API tokens')
  const { data } = await http.post('/api-tokens', { name, scopes: ['read', ...writeScopes], expiresInDays })
  return data.token
}

/** POST /api-tokens/:id/revoke. Works at once and for good; revoking it twice is fine. */
export async function revokeApiToken(id) {
  if (!API_TOKENS_AVAILABLE) return endpointUnavailable('Revoking API tokens')
  await http.post(`/api-tokens/${encodeURIComponent(id)}/revoke`)
}
