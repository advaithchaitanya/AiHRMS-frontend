/**
 * Purpose: Requests for an employee's collection records (docs/API_CONTRACT.md §10.2). Active records
 * come with the profile; only the archived ones are listed here. A record has its own `revision`, which
 * every change sends back; 409 when the record changed or was archived meanwhile. Nothing is deleted.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (/core/employees/{id}/collections/{categoryId}/records).
 */
import { endpointUnavailable } from '../../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../../shared/api/httpClient.js'
import { normalizeEmployeeReference } from '../../../../shared/domain/employee/employeeLookup.api.js'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'

export const RECORDS_AVAILABLE = true

// at: { employeeId, categoryId }
const pathOf = ({ employeeId, categoryId }, rest = '') => `/core/employees/${encodeURIComponent(employeeId)}/collections/${encodeURIComponent(categoryId)}/records${rest}`
const recordPath = (at, record, action = '') => pathOf(at, `/${encodeURIComponent(record.id)}${action}`)

/** The path of a file of a record, for FieldValueRenderer. */
export const recordFilePath = (at, record) => (field, file) => recordPath(at, record, `/files/${encodeURIComponent(field.id)}/${encodeURIComponent(file.id)}`)

/** GET …/records?archived=true&page=&page_size= → { items: [{ id, revision, values, archivedAt, archivedBy }], total, pageSize }, oldest first */
export async function listArchivedRecords(at, { page = 1, pageSize = 10 } = {}, signal) {
  if (!RECORDS_AVAILABLE) return endpointUnavailable('Archived records')
  const data = await http.get(pathOf(at, toQueryString({ archived: true, page, page_size: pageSize })), { signal })
  return {
    items: data.items.map((item) => ({
      id: item.id,
      revision: item.revision,
      values: item.values ?? {},
      archivedAt: item.archived_at,
      archivedBy: formatPersonName(normalizeEmployeeReference(item.archived_by)) || null,
    })),
    total: data.total,
    pageSize,
  }
}

/**
 * POST …/records { values, field_versions } → 201. 400 on `_` when no value is sent; 409 when the category is
 * archived, a field changed, or the employee has 100 active records in it.
 * @param {{ values: Record<string, unknown>, versions: Record<string, number> }} changes  by field id; a File among the values is uploaded
 */
export async function createRecord(at, { values, versions }) {
  if (!RECORDS_AVAILABLE) return endpointUnavailable('Adding records')
  await http.post(pathOf(at), { values, field_versions: versions })
}

/** PATCH …/records/:recordId { revision, values, field_versions } with only what changed; null clears. */
export async function updateRecord(at, record, { values, versions }) {
  if (!RECORDS_AVAILABLE) return endpointUnavailable('Editing records')
  await http.patch(recordPath(at, record), { revision: record.revision, values, field_versions: versions })
}

/** POST …/records/:recordId/archive { revision }. Its values are kept. */
export async function archiveRecord(at, record) {
  if (!RECORDS_AVAILABLE) return endpointUnavailable('Archiving records')
  await http.post(recordPath(at, record, '/archive'), { revision: record.revision })
}

/** POST …/records/:recordId/restore { revision } */
export async function restoreRecord(at, record) {
  if (!RECORDS_AVAILABLE) return endpointUnavailable('Restoring records')
  await http.post(recordPath(at, record, '/restore'), { revision: record.revision })
}
