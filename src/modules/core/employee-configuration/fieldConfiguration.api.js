/**
 * Purpose: Field-configuration changes (docs/API_CONTRACT.md §6.1): create and edit custom employee
 * fields, create collection categories, and create and edit collection fields. Converts the
 * backend's errors into form field messages. Reads still come from GET /core/configuration.
 *
 * BACKEND STATUS: served by nxt_hrms_backend's general API (camelCase, { data } envelope), not by
 * /core. Two parts of the V4.1 editor are built but switched off because the backend refuses them:
 * renaming standard fields (403 STANDARD_FIELD_READ_ONLY) and creating file upload fields (400,
 * no file storage). While their flags are false, no request is sent (contract §6.1).
 */
import { endpointUnavailable } from '../../../shared/api/apiError.js'
import { http } from '../../../shared/api/httpClient.js'

export const FIELD_EDITING_AVAILABLE = true
export const STANDARD_LABEL_EDITING_AVAILABLE = false
export const FILE_FIELD_CREATION_AVAILABLE = false

/** Limits from the backend validation (labels 1–255, 1–100 options, category key ≤ 100). */
export const FIELD_LIMITS = Object.freeze({ label: 255, optionLabel: 255, options: 100, categoryKey: 100 })

export const OPTION_TYPES = Object.freeze(['DROP_DOWN', 'MULTI_SELECT'])
export const takesOptions = (type) => OPTION_TYPES.includes(type)

// DECIMAL isn't an approved type. FILE_UPLOAD is offered, but saving it waits for
// FILE_FIELD_CREATION_AVAILABLE.
const BASE_TYPES = ['TEXT', 'DATE', 'DATE_TIME', 'TIME', 'FILE_UPLOAD', 'DROP_DOWN', 'MULTI_SELECT', 'PHONE_NUMBER', 'EMAIL']
export const CREATABLE_TYPES = Object.freeze({
  employee: Object.freeze(['EMPLOYEE', ...BASE_TYPES]),
  collection: Object.freeze(BASE_TYPES),
})

/** File formats an upload field can accept (V4.1 design), and the editor's starting limits. */
export const FILE_FORMATS = Object.freeze(['PDF', 'JPEG', 'PNG'])
export const FILE_DEFAULTS = Object.freeze({ mode: 'SINGLE', allowedTypes: ['PDF', 'JPEG'], maxFileSizeMb: 5, maxTotalSizeMb: 10 })
const MB = 1024 * 1024

/** Editor values (whole megabytes) from a stored config, which counts bytes. */
export function fileSettingsFromConfig(config) {
  if (!config) return { ...FILE_DEFAULTS, allowedTypes: [...FILE_DEFAULTS.allowedTypes] }
  const mb = (bytes, fallback) => (bytes ? Math.max(1, Math.round(bytes / MB)) : fallback)
  return {
    mode: config.mode,
    allowedTypes: config.allowedTypes.filter((type) => FILE_FORMATS.includes(type)),
    maxFileSizeMb: mb(config.maxFileSizeBytes, FILE_DEFAULTS.maxFileSizeMb),
    maxTotalSizeMb: mb(config.maxTotalSizeBytes, FILE_DEFAULTS.maxTotalSizeMb),
  }
}

/** Message per invalid setting ({ allowedTypes, maxFileSizeMb, maxTotalSizeMb }); empty when valid. */
export function validateFileSettings({ mode, allowedTypes, maxFileSizeMb, maxTotalSizeMb }) {
  const errors = {}
  const whole = (value) => Number.isInteger(value) && value >= 1
  if (allowedTypes.length === 0) errors.allowedTypes = 'Choose at least one file type.'
  if (!whole(maxFileSizeMb)) errors.maxFileSizeMb = 'Enter a whole number of MB, at least 1.'
  if (mode === 'MULTI') {
    if (!whole(maxTotalSizeMb)) errors.maxTotalSizeMb = 'Enter a whole number of MB, at least 1.'
    else if (whole(maxFileSizeMb) && maxTotalSizeMb < maxFileSizeMb) errors.maxTotalSizeMb = 'The total must be at least the size of one file.'
  }
  return errors
}

/** The wire config for the settings. A single-file field's total equals its file limit. */
function fileUploadConfigBody({ mode, allowedTypes, maxFileSizeMb, maxTotalSizeMb }) {
  return {
    mode,
    allowedTypes: FILE_FORMATS.filter((type) => allowedTypes.includes(type)),
    maxFileSizeBytes: maxFileSizeMb * MB,
    maxTotalSizeBytes: (mode === 'MULTI' ? maxTotalSizeMb : maxFileSizeMb) * MB,
  }
}

export const CATEGORY_KEY_PATTERN = /^[A-Z][A-Z0-9_]{0,99}$/

/** Suggested permanent key for a category label, e.g. "Work experience" → "WORK_EXPERIENCE". */
export function deriveCategoryKey(label) {
  const base = label
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!base) return ''
  return (/^[A-Z]/.test(base) ? base : `C_${base}`).slice(0, FIELD_LIMITS.categoryKey).replace(/_+$/, '')
}

const FIELD_FOR_PATH = { label: 'label', type: 'type', options: 'options', key: 'key', fileUploadConfig: 'fileUploadConfig' }

/**
 * Adds `formFieldErrors` ({ label, type, options, key }) to a backend error so forms can show each
 * message under its field. Validation details arrive as [{ path, message }].
 */
function withFormErrors(error, { nameTaken }) {
  const fields = {}
  if (Array.isArray(error?.details)) {
    for (const item of error.details) {
      const parts = String(item?.path ?? '').split('.')
      const field = FIELD_FOR_PATH[parts[0]]
      if (!field || fields[field]) continue
      fields[field] = parts[0] === 'options' && parts[1] !== undefined ? `Option ${Number(parts[1]) + 1}: ${item.message}` : item.message
    }
  }
  if (error?.code === 'NAME_TAKEN') fields.label = nameTaken
  if (error?.code === 'KEY_TAKEN') fields.key = 'This key is already used by another category, including archived ones. Keys are never reused.'
  if (error?.code === 'NO_FREE_SLOT') fields.type = error.message
  if (error) error.formFieldErrors = fields
  return error
}

/** True when the backend asks to confirm a change that affects existing values. */
export const needsExistingDataAcknowledgement = (error) => error?.code === 'EXISTING_DATA_ACK_REQUIRED'

/** { affectedCount, labelChanged, changedOptionsInUse: [{ key, change, count }] } from that error. */
export function acknowledgementDetails(error) {
  const details = error?.details ?? {}
  return {
    affectedCount: Number(details.affectedCount ?? 0),
    labelChanged: Boolean(details.labelChanged),
    changedOptionsInUse: Array.isArray(details.changedOptionsInUse) ? details.changedOptionsInUse : [],
  }
}

const FIELD_NAME_TAKEN = 'Another active field already uses this label.'

function fieldBody({ type, label, options, fileSettings }, { includeType }) {
  return {
    ...(includeType && { type }),
    label,
    ...(takesOptions(type) && { options: options.map((option) => ({ ...(option.key && { key: option.key }), label: option.label, isActive: option.isActive })) }),
    ...(includeType && type === 'FILE_UPLOAD' && { fileUploadConfig: fileUploadConfigBody(fileSettings) }),
  }
}

/** Creating a file upload field waits for backend support; every other type goes through. */
const blockedFileField = (field) => field.type === 'FILE_UPLOAD' && !FILE_FIELD_CREATION_AVAILABLE

async function send(call, messages) {
  try {
    return (await call())?.data ?? null
  } catch (error) {
    throw withFormErrors(error, messages)
  }
}

/**
 * POST /employee-fields { type, label, options? } → 201 { data: field }. The server picks the slot.
 * @param {{ type: string, label: string, options: { key?: string, label: string, isActive: boolean }[] }} field
 */
export async function createEmployeeField(field) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Adding employee fields')
  if (blockedFileField(field)) return endpointUnavailable('Adding file upload fields')
  return send(() => http.post('/employee-fields', fieldBody(field, { includeType: true })), { nameTaken: FIELD_NAME_TAKEN })
}

/** PATCH /employee-fields/:field { label, options?, acknowledgeExistingData? } — custom fields only. */
export async function updateEmployeeField(fieldKey, field, { acknowledgeExistingData = false } = {}) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Editing employee fields')
  const body = { ...fieldBody(field, { includeType: false }), ...(acknowledgeExistingData && { acknowledgeExistingData: true }) }
  return send(() => http.patch(`/employee-fields/${encodeURIComponent(fieldKey)}`, body), { nameTaken: FIELD_NAME_TAKEN })
}

/**
 * PATCH /employee-fields/:standardKey { label } → the tenant's display label for a standard field.
 * Proposed in contract §6.1; the backend answers 403 today, so this stays gated.
 */
export async function updateStandardFieldLabel(fieldKey, label) {
  if (!STANDARD_LABEL_EDITING_AVAILABLE) return endpointUnavailable('Renaming standard fields')
  return send(() => http.patch(`/employee-fields/${encodeURIComponent(fieldKey)}`, { label }), { nameTaken: FIELD_NAME_TAKEN })
}

/** POST /collection-categories { key, label } → 201 { data: { id, key, label } }. */
export async function createCollectionCategory({ key, label }) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Adding collection categories')
  return send(() => http.post('/collection-categories', { key, label }), { nameTaken: 'Another category already uses this name.' })
}

/** POST /collection-categories/:categoryId/fields { type, label, options? } → 201 { data: field }. */
export async function createCollectionField(categoryId, field) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Adding collection fields')
  if (blockedFileField(field)) return endpointUnavailable('Adding file upload fields')
  return send(() => http.post(`/collection-categories/${encodeURIComponent(categoryId)}/fields`, fieldBody(field, { includeType: true })), {
    nameTaken: 'Another active field in this category already uses this label.',
  })
}

/** PATCH /collection-categories/:categoryId/fields/:field { label, options?, acknowledgeExistingData? }. */
export async function updateCollectionField(categoryId, fieldKey, field, { acknowledgeExistingData = false } = {}) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Editing collection fields')
  const body = { ...fieldBody(field, { includeType: false }), ...(acknowledgeExistingData && { acknowledgeExistingData: true }) }
  return send(() => http.patch(`/collection-categories/${encodeURIComponent(categoryId)}/fields/${encodeURIComponent(fieldKey)}`, body), {
    nameTaken: 'Another active field in this category already uses this label.',
  })
}
