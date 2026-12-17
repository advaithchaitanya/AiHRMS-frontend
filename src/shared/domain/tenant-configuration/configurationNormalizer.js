/**
 * Purpose: Converts the tenant configuration response (docs/API_CONTRACT.md §6) into the app's
 * field-definition shape, once, at the boundary. Unknown types are kept and flagged rather than
 * guessed; malformed entries are dropped and counted so screens can warn instead of losing data
 * silently.
 */
import { ApiError, ERROR_CODES } from '../../api/apiError.js'
import { isSupportedFieldType } from '../fields/constants/fieldTypes.js'

const KINDS = new Set(['standard', 'custom', 'relationship'])

function normalizeOptions(options) {
  if (!Array.isArray(options)) return []
  return options
    .filter((option) => option && typeof option.key === 'string')
    .map((option) => ({ value: option.key, label: option.label ?? option.key, active: option.is_active !== false }))
}

function normalizeFileConfig(config) {
  if (!config) return null
  return {
    mode: config.mode === 'MULTI' ? 'MULTI' : 'SINGLE',
    allowedTypes: Array.isArray(config.allowed_types) ? config.allowed_types : [],
    maxFileSizeBytes: config.max_file_size_bytes ?? null,
    maxTotalSizeBytes: config.max_total_size_bytes ?? null,
  }
}

function normalizeField(item) {
  if (!item?.id || typeof item.label !== 'string') return null
  const kind = KINDS.has(item.kind) ? item.kind : 'custom'
  return {
    id: item.id,
    field: item.field_key ?? null,
    label: item.label,
    defaultLabel: item.default_label ?? null,
    type: item.type ?? null,
    kind,
    supported: kind === 'relationship' || isSupportedFieldType(item.type),
    options: normalizeOptions(item.options),
    fileUploadConfig: normalizeFileConfig(item.file_upload_config),
    // Sent back with a value, so a field edited meanwhile is a conflict. Null for standard fields.
    version: item.version ?? null,
  }
}

function normalizeFields(items) {
  const list = Array.isArray(items) ? items : []
  const fields = list.map(normalizeField).filter(Boolean)
  return { fields, dropped: list.length - fields.length }
}

function normalizeCapacity(items) {
  if (!Array.isArray(items)) return []
  return items.filter((item) => item?.type).map((item) => ({ type: item.type, used: Number(item.used ?? 0), total: Number(item.total ?? 0) }))
}

export function normalizeConfiguration(data) {
  if (!data || !Array.isArray(data.employee_fields) || !Array.isArray(data.collection_categories)) {
    throw new ApiError({ status: 200, code: ERROR_CODES.MALFORMED_RESPONSE, message: "The configuration response doesn't match the expected format." })
  }
  const employee = normalizeFields(data.employee_fields)
  let dropped = employee.dropped
  const categories = data.collection_categories
    .filter((category) => category?.id && typeof category.label === 'string')
    .map((category) => {
      const result = normalizeFields(category.fields)
      dropped += result.dropped
      return { id: category.id, key: category.key ?? null, label: category.label, fields: result.fields, capacity: normalizeCapacity(category.capacity) }
    })

  return {
    employeeFields: employee.fields,
    employeeCapacity: normalizeCapacity(data.employee_capacity),
    collectionCategories: categories,
    droppedEntries: dropped,
  }
}
