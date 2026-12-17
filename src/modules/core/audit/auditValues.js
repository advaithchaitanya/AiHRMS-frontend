/**
 * Purpose: Puts the stored before and after values of an audit entry into words. Files are shown by type and
 * size only: the audit log has no file names, and none is shown even if one were there.
 */
import { formatDateTime } from '../../../shared/utils/formatDate.js'
import { formatFileSize } from '../../../shared/utils/formatFileSize.js'

const FILE_TYPES = new Set(['PDF', 'JPEG', 'PNG'])
const IMAGES = new Set(['photo', 'logo', 'banner'])
const TIMESTAMP = /^\d{4}-\d\d-\d\dT\d\d:\d\d/
// Shown elsewhere in the entry.
const HIDDEN = new Set(['changed_fields', 'mcp_token', 'values'])
const LABELS = { is_tenant_admin: 'Tenant administrator', api_tokens_revoked: 'API tokens revoked', max_file_size_bytes: 'Maximum file size', max_total_size_bytes: 'Maximum total size' }

/** "department_id" → "Department", "custom_text_field_1" → "Custom text field 1" */
export function keyLabel(key) {
  if (LABELS[key]) return LABELS[key]
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_id$/, '').replaceAll('_', ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const isFile = (value) => FILE_TYPES.has(value.type) || ('id' in value && 'name' in value && 'size' in value)
const fileText = (file) => ['File', file.type, formatFileSize(file.size)].filter(Boolean).join(', ')

/**
 * One stored value as lines of text.
 * @param {{ id: string, name: string }|null} actor  whose id is shown by name, e.g. in "Archived by"
 * @returns {string[]}  empty when there is no value
 */
export function valueLines(value, actor, key = '') {
  if (value === null || value === undefined || value === '') return []
  if (typeof value === 'boolean') return [value ? 'Yes' : 'No']
  if (typeof value === 'number') return [/_bytes$/.test(key) ? formatFileSize(value) : String(value)]
  if (typeof value === 'string') {
    if (actor && value === actor.id) return [actor.name]
    return [TIMESTAMP.test(value) ? formatDateTime(value) || value : value]
  }
  if (Array.isArray(value)) return value.flatMap((item) => valueLines(item, actor))
  if (isFile(value)) return [fileText(value)]
  if (IMAGES.has(key)) return [`A ${key}`] // the entry that removes one has its id only
  if ('label' in value) return [value.is_active === false ? `${value.label} (inactive)` : String(value.label)]
  return Object.entries(value).map(([name, item]) => `${keyLabel(name)}: ${valueLines(item, actor, name).join(', ') || 'none'}`)
}

/** @returns {{ key: string, label: string, before: string[], after: string[] }[]} */
export function changeRows({ oldValues, newValues, actor }) {
  const keys = new Set([...Object.keys(oldValues ?? {}), ...Object.keys(newValues ?? {})])
  return [...keys]
    .filter((key) => !HIDDEN.has(key))
    .map((key) => ({ key, label: keyLabel(key), before: valueLines(oldValues?.[key], actor, key), after: valueLines(newValues?.[key], actor, key) }))
}
