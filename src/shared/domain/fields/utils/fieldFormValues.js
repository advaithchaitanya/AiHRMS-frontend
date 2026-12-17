/**
 * Purpose: Converts a field's stored value to what its form control edits and back to what the API
 * takes (docs/API_CONTRACT.md §10), and checks it as the backend does.
 */
import { normalizeEmployeeReference } from '../../employee/employeeLookup.api.js'
import { fileProblem, isPhoto } from './fileRules.js'

export const TEXT_VALUE_MAX = 2000
const MAX_LENGTH = { TEXT: TEXT_VALUE_MAX, PHONE_NUMBER: 30, EMAIL: 254 }
// How the digits may be grouped, and which digits: 10 (India, with or without +91), or + and a country code.
const PHONE_LAYOUT = /^\+?(?:\d|\(\d+\))(?:[ .-]{0,3}(?:\d|\(\d+\)))*$/
const PHONE_DIGITS = /^(?:(?:\+91)?[1-9]\d{9}|\+(?!91)[1-9]\d{7,14})$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The range of custom dates. */
export const DATE_MIN = '1900-01-01'
export const DATE_MAX = '2100-12-31'

/** Whether FieldInput can edit this field. */
export const isEditableField = (field) => field.type === 'EMPLOYEE' || (field.supported && field.kind !== 'relationship')

export const maxLengthOf = (field) => MAX_LENGTH[field.type]

const isPhoneNumber = (text) => PHONE_LAYOUT.test(text) && PHONE_DIGITS.test(text.replace(/[^\d+]/g, ''))

const pad = (number) => String(number).padStart(2, '0')

/** UTC text → the local "YYYY-MM-DDTHH:MM[:SS]" of a datetime-local input. */
function toLocalInput(raw) {
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return ''
  const seconds = date.getSeconds() ? `:${pad(date.getSeconds())}` : ''
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}${seconds}`
}

/** @returns {string | string[] | object | object[] | null}  option keys for MULTI_SELECT, a person for EMPLOYEE, a list for files, text otherwise */
export function toFormValue(field, raw) {
  if (field.type === 'EMPLOYEE') return normalizeEmployeeReference(raw)
  if (field.type === 'MULTI_SELECT' || field.type === 'FILE_UPLOAD') return Array.isArray(raw) ? raw : []
  if (raw === null || raw === undefined) return ''
  return field.type === 'DATE_TIME' ? toLocalInput(raw) : String(raw)
}

/** @returns {string | string[] | File | (File | { id: string })[] | null}  null clears the value; a stored file left out of its list is deleted */
function toRequestValue(field, value) {
  if (field.type === 'EMPLOYEE') return value?.id ?? null
  if (field.type === 'MULTI_SELECT') return value.length ? [...value].sort() : null // order means nothing
  if (field.type === 'FILE_UPLOAD') {
    const files = value.map((file) => (file instanceof File ? file : { id: file.id }))
    if (files.length === 0) return null
    return isPhoto(field) ? files[0] : files
  }
  const text = value.trim()
  if (!text) return null
  return field.type === 'DATE_TIME' ? new Date(text).toISOString() : text
}

const isSameValue = (field, a, b) => JSON.stringify(toRequestValue(field, a)) === JSON.stringify(toRequestValue(field, b))

/** What is wrong with a form value, or undefined. */
function fieldProblem(field, value) {
  if (field.type === 'FILE_UPLOAD') return fileProblem(field, value)
  if (typeof value !== 'string' || !value.trim()) return undefined
  const text = value.trim()
  if (field.type === 'PHONE_NUMBER' && !isPhoneNumber(text)) return 'Enter a 10-digit phone number, or one starting with + and the country code.'
  if (field.type === 'EMAIL' && !EMAIL_PATTERN.test(text)) return 'Enter a valid email address, like name@company.com.'
  if ((field.type === 'DATE' || field.type === 'DATE_TIME') && (text.slice(0, 10) < DATE_MIN || text.slice(0, 10) > DATE_MAX)) return 'Enter a year from 1900 to 2100.'
  return undefined
}

/**
 * { field id: message } for a form with FieldInputs. Only changed values are checked, so an old one that breaks a
 * newer rule doesn't block the rest. A half filled in date or time counts: the browser reports it as empty.
 */
export function fieldProblems(fields, values, initial, form) {
  const problems = {}
  for (const field of fields) {
    let message
    if (form.elements.namedItem(field.id)?.validity?.badInput) message = 'Fill in the whole value, or clear it.'
    else if (!isSameValue(field, values[field.id], initial[field.id])) message = fieldProblem(field, values[field.id])
    if (message) problems[field.id] = message
  }
  return problems
}

/** What changed, as the API takes it: the values by field id, and the version of each of those fields. */
export function changedValues(fields, values, initial) {
  const changed = fields.filter((field) => !isSameValue(field, values[field.id], initial[field.id]))
  return {
    values: Object.fromEntries(changed.map((field) => [field.id, toRequestValue(field, values[field.id])])),
    versions: Object.fromEntries(changed.map((field) => [field.id, field.version])),
  }
}
