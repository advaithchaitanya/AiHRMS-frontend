/**
 * Purpose: Turns a raw stored value (docs/API_CONTRACT.md §10 value encoding) into a typed display
 * value for its field definition. Empty values become "missing"; unknown types stay "unsupported"
 * rather than being guessed.
 */
import { normalizeEmployeeReference } from '../../employee/employeeLookup.api.js'
import { DATE_MAX, DATE_MIN } from './fieldFormValues.js'

const isEmpty = (raw) => raw === null || raw === undefined || raw === '' || (Array.isArray(raw) && raw.length === 0)

// A year such as 0026 would read as 2026 (or 1926) once formatted, so it is shown as it is stored.
const isOddDate = (text) => /^\d{4}-\d{2}-\d{2}/.test(text) && (text.slice(0, 10) < DATE_MIN || text.slice(0, 10) > DATE_MAX)
const ODD_DATE_NOTE = 'check the year'

function parseLocalDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

function optionFor(field, key) {
  const option = field.options.find((item) => item.value === key)
  if (!option) return { label: String(key), note: 'no longer an option' }
  return { label: option.label, note: option.active ? null : 'inactive option' }
}

/**
 * @returns {{ kind: 'missing' } | { kind: 'text', text: string, note?: string } | { kind: 'tags', items: { label: string, note: string|null }[] }
 *   | { kind: 'files', files: { id: string, name: string, sizeBytes: number|null, url?: string }[] } | { kind: 'employee', person: object }
 *   | { kind: 'unsupported' }}
 */
export function normalizeFieldValue(field, raw) {
  if (isEmpty(raw)) return { kind: 'missing' }

  if (field.kind === 'relationship') {
    if (field.type === 'EMPLOYEE') {
      const person = normalizeEmployeeReference(raw)
      return person ? { kind: 'employee', person } : { kind: 'missing' }
    }
    return raw?.name ? { kind: 'text', text: raw.name } : { kind: 'missing' }
  }

  switch (field.type) {
    case 'TEXT':
    case 'EMAIL':
    case 'PHONE_NUMBER':
      return { kind: 'text', text: String(raw) }
    case 'DATE': {
      if (isOddDate(String(raw))) return { kind: 'text', text: String(raw), note: ODD_DATE_NOTE }
      const date = parseLocalDate(String(raw))
      return date ? { kind: 'text', text: date.toLocaleDateString(undefined, { dateStyle: 'medium' }) } : { kind: 'text', text: String(raw), note: 'unrecognized date' }
    }
    case 'DATE_TIME': {
      if (isOddDate(String(raw))) return { kind: 'text', text: `${String(raw).slice(0, 16).replace('T', ' ')} UTC`, note: ODD_DATE_NOTE }
      const date = new Date(raw)
      return Number.isNaN(date.getTime()) ? { kind: 'text', text: String(raw), note: 'unrecognized date and time' } : { kind: 'text', text: date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) }
    }
    case 'TIME': {
      const match = /^(\d{2}):(\d{2})/.exec(String(raw))
      if (!match) return { kind: 'text', text: String(raw), note: 'unrecognized time' }
      return { kind: 'text', text: new Date(1970, 0, 1, Number(match[1]), Number(match[2])).toLocaleTimeString(undefined, { timeStyle: 'short' }) }
    }
    case 'DROP_DOWN': {
      const option = optionFor(field, raw)
      return { kind: 'text', text: option.label, note: option.note ?? undefined }
    }
    case 'MULTI_SELECT':
      return Array.isArray(raw) ? { kind: 'tags', items: raw.map((key) => optionFor(field, key)) } : { kind: 'unsupported' }
    case 'FILE_UPLOAD': {
      const list = (Array.isArray(raw) ? raw : [raw]).filter((file) => file?.id)
      return list.length ? { kind: 'files', files: list.map((file) => ({ id: file.id, name: file.name ?? 'Unnamed file', sizeBytes: file.size ?? null, url: file.url })) } : { kind: 'missing' }
    }
    default:
      return { kind: 'unsupported' }
  }
}
