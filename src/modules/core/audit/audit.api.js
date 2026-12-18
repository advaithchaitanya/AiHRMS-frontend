/**
 * Purpose: Requests for the audit log (docs/API_CONTRACT.md §12), read only, and the names of its actions,
 * record types and channels. Entries never hold passwords, tokens or file names.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/audit-logs, general API in { data }).
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'

export const AUDIT_AVAILABLE = true
const PAGE_SIZE = 25

export const ACTIONS = Object.freeze({
  CREATE: 'Created',
  UPDATE: 'Updated',
  ARCHIVE: 'Archived',
  RESTORE: 'Restored',
  CLEAR: 'Field cleared',
  STATUS_CHANGE: 'Status changed',
  PASSWORD_CHANGE: 'Password changed',
  PASSWORD_RESET: 'Password reset',
  REVOKE: 'Token revoked',
  LOGIN: 'Signed in',
  LOGOUT: 'Signed out',
  TOOL_CALL: 'Read by an AI client',
})

export const RECORD_TYPES = Object.freeze({
  employee: 'Employee',
  employee_collection_record: 'Collection record',
  department: 'Department',
  designation: 'Designation',
  employee_field_config: 'Employee field',
  employee_collection_category: 'Collection category',
  employee_collection_config: 'Collection field',
  tenant: 'Organization',
  tenant_setup: 'Organization setup',
  api_token: 'API token',
  mcp_tool: 'AI client tool',
})

export const CHANNELS = Object.freeze({ UI: 'Portal', MCP: 'AI client' })

/** Midnight of a "YYYY-MM-DD" in the viewer's time zone, moved by whole days. */
function localMidnight(text, addDays = 0) {
  const [year, month, day] = text.split('-').map(Number)
  return new Date(year, month - 1, day + addDays).toISOString()
}

/**
 * GET /audit-logs?action=&entityType=&channel=&actorId=&tokenId=&changesOnly=&from=&to=&page=&pageSize= → { items, total, pageSize },
 * newest first. Items: { id, action, entityType, actor: { id, code, name } | null, channel, token: { id, name } | null,
 * description, createdAt }, without the values.
 * @param {{ action?: string, entityType?: string, channel?: string, actorId?: string, tokenId?: string, changesOnly?: boolean,
 *   from?: string, to?: string }} filters  from, to: local days, both included. changesOnly: leave out what AI clients only read.
 */
export async function listAuditLogs({ from, to, changesOnly, ...filters }, page = 1, signal) {
  if (!AUDIT_AVAILABLE) return endpointUnavailable('The audit log')
  const query = { ...filters, changesOnly: changesOnly || undefined, from: from && localMidnight(from), to: to && localMidnight(to, 1), page, pageSize: PAGE_SIZE }
  const { data, meta } = await http.get(`/audit-logs${toQueryString(query)}`, { signal })
  return { items: data, total: meta.total, pageSize: PAGE_SIZE }
}

/** GET /audit-logs/tokens → [{ id, name }]: every token the log names, by name. For the Token filter. */
export async function listAuditTokens(signal) {
  if (!AUDIT_AVAILABLE) return endpointUnavailable('The audit log')
  const { data } = await http.get('/audit-logs/tokens', { signal })
  return data.map((token) => ({ id: token.id, name: token.name }))
}

/**
 * GET /audit-logs/:id?page=&pageSize= → the entry with oldValues, newValues, names (what the ids
 * and internal keys in them stand for), ipAddress and userAgent. A cleared field
 * keeps a copy of its values: oldValues.values is one page of them, and valuesPage ({ page, pageSize, total }) says which.
 */
export async function getAuditLog(id, page = 1, signal) {
  if (!AUDIT_AVAILABLE) return endpointUnavailable('The audit log')
  const { data } = await http.get(`/audit-logs/${encodeURIComponent(id)}${toQueryString({ page, pageSize: PAGE_SIZE })}`, { signal })
  return data
}
