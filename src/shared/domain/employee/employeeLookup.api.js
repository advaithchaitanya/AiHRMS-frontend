/**
 * Purpose: Searchable employee lookup for relationship pickers (department head, manager, custom
 * employee references). Returns only id, name and employee code. docs/API_CONTRACT.md §5.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/employees/lookup); EMPLOYEE_LOOKUP_AVAILABLE is true.
 */
import { endpointUnavailable } from '../../api/apiError.js'
import { http, toQueryString } from '../../api/httpClient.js'

export const EMPLOYEE_LOOKUP_AVAILABLE = true

/**
 * GET /core/employees/lookup?search=&limit= → { items: [{ id, first_name, middle_name, last_name, employee_code }] }
 * @returns {Promise<{ id: string, firstName: string, middleName: string, lastName: string, code: string }[]>}
 */
export async function lookupEmployees({ search = '', limit = 20 } = {}, signal) {
  if (!EMPLOYEE_LOOKUP_AVAILABLE) return endpointUnavailable('Employee lookup')
  const data = await http.get(`/core/employees/lookup${toQueryString({ search, limit })}`, { signal })
  return (data?.items ?? []).map(normalizeEmployeeReference)
}

/** Wire employee reference → app shape. Also used for embedded references; an already converted one stays as it is. */
export function normalizeEmployeeReference(item) {
  if (!item?.id) return null
  if ('firstName' in item) return item
  return {
    id: item.id,
    firstName: item.first_name ?? '',
    middleName: item.middle_name ?? '',
    lastName: item.last_name ?? '',
    code: item.employee_code ?? '',
  }
}
