/**
 * Purpose: Puts the stored before and after values of an audit entry into words: ids and internal keys by what
 * they stand for (the entry's `names`), and an id only when nobody knows it. Files are shown by type and
 * size only: the audit log has no file names, and none is shown even if one were there.
 */
import { formatDateTime } from '../../../shared/utils/formatDate.js'
import { formatFileSize } from '../../../shared/utils/formatFileSize.js'
import { statusLabel } from '../employees/components/employmentStatus.js'

const FILE_TYPES = new Set(['PDF', 'JPEG', 'PNG'])
const IMAGES = new Set(['photo', 'logo', 'banner'])
const TIMESTAMP = /^\d{4}-\d\d-\d\dT\d\d:\d\d/
// Shown elsewhere in the entry; `key` is a category's internal name.
const HIDDEN = new Set(['changed_fields', 'mcp_token', 'values', 'key'])
const LABELS = { is_tenant_admin: 'Tenant administrator', api_tokens_revoked: 'API tokens revoked', max_file_size_bytes: 'Maximum file size', max_total_size_bytes: 'Maximum total size' }

/** "department_id" → "Department", "custom_text_field_1" → the field's label at the time */
export function keyLabel(key, names) {
  if (names?.fields[key]) return names.fields[key]
  if (LABELS[key]) return LABELS[key]
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_id$/, '').replaceAll('_', ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const isFile = (value) => FILE_TYPES.has(value.type) || ('id' in value && 'name' in value && 'size' in value)
const fileText = (file) => ['File', file.type, formatFileSize(file.size)].filter(Boolean).join(', ')

/** "Mira Rao · EMP-7" or "Engineering"; undefined when nobody knows the id. */
export function recordName(id, names) {
  const record = names.records[id]
  return record && [record.name, record.code].filter(Boolean).join(' · ')
}

/**
 * One stored value as lines of text.
 * @param {{ records: object, fields: object, category: string|null, options: { key: string, label: string }[] }} names  the entry's
 * @returns {string[]}  empty when there is no value
 */
export function valueLines(value, names, key = '') {
  if (value === null || value === undefined || value === '') return []
  if (typeof value === 'boolean') return [value ? 'Yes' : 'No']
  if (typeof value === 'number') return [/_bytes$/.test(key) ? formatFileSize(value) : String(value)]
  if (typeof value === 'string') {
    if (key === 'field') return [keyLabel(value, names)]
    if (key === 'category') return [names.category ?? value]
    if (key === 'employment_status') return [statusLabel(value)]
    const known = recordName(value, names) ?? (key === '' ? names.options.find((option) => option.key === value)?.label : undefined) // '': a cleared value
    if (known) return [known]
    return [TIMESTAMP.test(value) ? formatDateTime(value) || value : value]
  }
  if (Array.isArray(value)) return value.flatMap((item) => valueLines(item, names))
  if (isFile(value)) return [fileText(value)]
  if (IMAGES.has(key)) return [`A ${key}`] // the entry that removes one has its id only
  if ('label' in value) return [value.is_active === false ? `${value.label} (inactive)` : String(value.label)]
  return Object.entries(value).map(([name, item]) => `${keyLabel(name, names)}: ${valueLines(item, names, name).join(', ') || 'none'}`)
}

/** @returns {{ key: string, label: string, before: string[], after: string[] }[]} */
export function changeRows({ oldValues, newValues, names }) {
  const keys = new Set([...Object.keys(oldValues ?? {}), ...Object.keys(newValues ?? {})])
  return [...keys]
    .filter((key) => !HIDDEN.has(key))
    .map((key) => ({ key, label: keyLabel(key, names), before: valueLines(oldValues?.[key], names, key), after: valueLines(newValues?.[key], names, key) }))
}
