/**
 * Purpose: Field-configuration requests (docs/API_CONTRACT.md §6.1): create and edit custom employee fields,
 * collection categories and collection fields, and archive, restore and clear them. Converts the backend's
 * errors into form field messages. Active fields are read from GET /core/configuration; only the archived
 * ones are listed here.
 *
 * BACKEND STATUS: served by nxt_hrms_backend's general API (camelCase, { data } envelope), not by /core.
 * Renaming standard fields is built but switched off, because the backend refuses it (403
 * STANDARD_FIELD_READ_ONLY). While its flag is false, no request is sent (contract §6.1).
 */
import { ApiError, endpointUnavailable, sentence } from '../../../shared/api/apiError.js'
import { http, toQueryString } from '../../../shared/api/httpClient.js'
import { isSupportedFieldType } from '../../../shared/domain/fields/constants/fieldTypes.js'

export const FIELD_EDITING_AVAILABLE = true
export const STANDARD_LABEL_EDITING_AVAILABLE = false

/** Limits from the backend validation (labels 1–255, 1–100 options, category key ≤ 100). */
export const FIELD_LIMITS = Object.freeze({ label: 255, optionLabel: 255, options: 100, categoryKey: 100 })

export const OPTION_TYPES = Object.freeze(['DROP_DOWN', 'MULTI_SELECT'])
export const takesOptions = (type) => OPTION_TYPES.includes(type)

// DECIMAL isn't an approved type.
const BASE_TYPES = ['TEXT', 'DATE', 'DATE_TIME', 'TIME', 'FILE_UPLOAD', 'DROP_DOWN', 'MULTI_SELECT', 'PHONE_NUMBER', 'EMAIL']
export const CREATABLE_TYPES = Object.freeze({
  employee: Object.freeze(['EMPLOYEE', ...BASE_TYPES]),
  collection: Object.freeze(BASE_TYPES),
})

/** File formats an upload field can accept (V4.1 design), and the editor's starting limits. */
export const FILE_FORMATS = Object.freeze(['PDF', 'JPEG', 'PNG'])
export const FILE_DEFAULTS = Object.freeze({ mode: 'SINGLE', allowedTypes: ['PDF', 'JPEG'], maxFileSizeMb: 5, maxTotalSizeMb: 10 })
export const FILE_SIZE_LIMITS_MB = Object.freeze({ file: 10, total: 20 })
const MB = 1024 * 1024

/** Editor values (megabytes) from a stored config, which counts bytes. */
export function fileSettingsFromConfig(config) {
  if (!config) return { ...FILE_DEFAULTS, allowedTypes: [...FILE_DEFAULTS.allowedTypes] }
  const mb = (bytes, fallback) => (bytes ? Number((bytes / MB).toFixed(2)) : fallback)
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
  const sizeError = (value, max) => (Number.isInteger(value) && value >= 1 && value <= max ? undefined : `Enter a whole number from 1 to ${max}.`)
  const fileError = sizeError(maxFileSizeMb, FILE_SIZE_LIMITS_MB.file)
  if (allowedTypes.length === 0) errors.allowedTypes = 'Choose at least one file type.'
  if (fileError) errors.maxFileSizeMb = fileError
  if (mode === 'MULTI') {
    const totalError = sizeError(maxTotalSizeMb, FILE_SIZE_LIMITS_MB.total)
    if (totalError) errors.maxTotalSizeMb = totalError
    else if (!fileError && maxTotalSizeMb < maxFileSizeMb) errors.maxTotalSizeMb = 'The total must be at least the size of one file.'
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

const FIELD_FOR_PATH = { label: 'label', type: 'type', options: 'options', key: 'key' }
const FILE_SETTING_FOR_PATH = { allowedTypes: 'allowedTypes', maxFileSizeBytes: 'maxFileSizeMb', maxTotalSizeBytes: 'maxTotalSizeMb' }

/** Every slot of the type is taken; says which archived fields hold one. */
function noFreeSlotMessage({ archivedFields = [] } = {}) {
  if (archivedFields.length === 0) return 'Every slot for this type is used by an active field. Archive one and clear it to free its slot.'
  return `Every slot for this type is used. These archived fields still hold one: ${archivedFields.map((field) => field.label).join(', ')}. Clear one to free its slot.`
}

/**
 * Adds `formFieldErrors` ({ label, type, options, key, file }) to a backend error so forms can show each
 * message under its field. Validation details arrive as [{ path, message }].
 */
function withFormErrors(error, { nameTaken }) {
  const fields = {}
  if (Array.isArray(error?.details)) {
    for (const item of error.details) {
      const parts = String(item?.path ?? '').split('.')
      if (parts[0] === 'fileUploadConfig') {
        fields.file = { ...fields.file, [FILE_SETTING_FOR_PATH[parts[1]] ?? 'allowedTypes']: sentence(item.message) }
        continue
      }
      const field = FIELD_FOR_PATH[parts[0]]
      if (!field || fields[field]) continue
      fields[field] = parts[0] === 'options' && parts[1] !== undefined ? `Option ${Number(parts[1]) + 1}: ${sentence(item.message)}` : sentence(item.message)
    }
  }
  if (error?.code === 'NAME_TAKEN') fields.label = nameTaken
  if (error?.code === 'KEY_TAKEN') fields.key = 'This key is already used by another category, including archived ones. Keys are never reused.'
  if (error?.code === 'NO_FREE_SLOT') fields.type = noFreeSlotMessage(error.details)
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

function fieldBody({ type, label, options, fileSettings }, { includeType }) {
  return {
    ...(includeType && { type }),
    ...(label !== undefined && { label }),
    ...(takesOptions(type) && options && { options: options.map((option) => ({ ...(option.key && { key: option.key }), label: option.label, isActive: option.isActive })) }),
    ...(includeType && type === 'FILE_UPLOAD' && { fileUploadConfig: fileUploadConfigBody(fileSettings) }),
  }
}

async function send(call, messages) {
  try {
    return (await call())?.data ?? null
  } catch (error) {
    throw withFormErrors(error, messages)
  }
}

// Employee fields and the fields of a category have the same routes under a different base. categoryId null = employee fields.
const fieldsBase = (categoryId) => (categoryId ? `/collection-categories/${encodeURIComponent(categoryId)}/fields` : '/employee-fields')
const fieldAt = (categoryId, fieldKey, action = '') => `${fieldsBase(categoryId)}/${encodeURIComponent(fieldKey)}${action}`
const categoryAt = (id, action = '') => `/collection-categories/${encodeURIComponent(id)}${action}`

const nameTakenIn = (categoryId) => ({ nameTaken: categoryId ? 'Another active field in this category already uses this label.' : 'Another active field already uses this label.' })

/**
 * POST {base} { type, label, options?, fileUploadConfig? } → 201 { data: field }. The server picks the slot.
 * 409 NAME_TAKEN, NO_FREE_SLOT, CATEGORY_ARCHIVED.
 * @param {string|null} categoryId  null for an employee field
 * @param {{ type: string, label: string, options: { key?: string, label: string, isActive: boolean }[], fileSettings: object }} field
 */
export async function createField(categoryId, field) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Adding fields')
  return send(() => http.post(fieldsBase(categoryId), fieldBody(field, { includeType: true })), nameTakenIn(categoryId))
}

/**
 * PATCH {base}/:field { label?, options?, acknowledgeExistingData? } with only what changed. Options go as the
 * whole list, so saving over someone else's edit would undo it; the backend doesn't check that, so the
 * version is compared first.
 * @param {{ id: string, version: number }} field  the field as it was opened
 * @param {{ label?: string, options?: object[] }} changes
 */
export async function updateField(categoryId, field, changes, { acknowledgeExistingData = false } = {}) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Editing fields')
  const body = { ...fieldBody({ type: field.type, ...changes }, { includeType: false }), ...(acknowledgeExistingData && { acknowledgeExistingData: true }) }
  return send(async () => {
    const { data: current } = await http.get(fieldAt(categoryId, field.id))
    if (current.version !== field.version) throw new ApiError({ status: 409, code: 'CONFLICT', message: 'This field was changed by someone else' })
    return http.patch(fieldAt(categoryId, field.id), body)
  }, nameTakenIn(categoryId))
}

/**
 * PATCH /employee-fields/:standardKey { label } → the tenant's display label for a standard field.
 * Proposed in contract §6.1; the backend answers 403 today, so this stays gated.
 */
export async function updateStandardFieldLabel(fieldKey, label) {
  if (!STANDARD_LABEL_EDITING_AVAILABLE) return endpointUnavailable('Renaming standard fields')
  return send(() => http.patch(fieldAt(null, fieldKey), { label }), nameTakenIn(null))
}

/** GET {base}?archived=true → archived fields, shaped like the configuration's fields plus archivedAt and archivedBy. */
export async function listArchivedFields(categoryId, signal) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Archived fields')
  const { data } = await http.get(`${fieldsBase(categoryId)}?archived=true`, { signal })
  return data
    .filter((item) => item.type !== 'DECIMAL') // left out everywhere in the portal (contract §6)
    .map((item) => {
      const kind = item.type === 'EMPLOYEE' ? 'relationship' : 'custom'
      return {
        id: item.field,
        label: item.label,
        type: item.type,
        kind,
        supported: kind === 'relationship' || isSupportedFieldType(item.type),
        options: (item.options ?? []).map((option) => ({ value: option.key, label: option.label, active: option.isActive })),
        fileUploadConfig: item.fileUploadConfig ?? null,
        version: item.version,
        archivedAt: item.archivedAt,
        archivedBy: item.archivedBy?.name ?? null,
      }
    })
}

const wasArchived = (preview) => preview.blockers.some((blocker) => blocker.code === 'ALREADY_ARCHIVED')

/** POST {base}/:field/archive?preview=true, which changes nothing → { alreadyArchived, rowsWithValues }. */
export async function previewFieldArchive(categoryId, fieldKey, signal) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Archiving fields')
  const { data } = await http.post(fieldAt(categoryId, fieldKey, '/archive?preview=true'), undefined, { signal })
  return { alreadyArchived: wasArchived(data), rowsWithValues: data.effects.rowsWithValues }
}

/** POST {base}/:field/archive; 409 ALREADY_ARCHIVED. Values are kept. */
export async function archiveField(categoryId, fieldKey) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Archiving fields')
  await http.post(fieldAt(categoryId, fieldKey, '/archive'))
}

/** POST {base}/:field/restore; 409 NOT_ARCHIVED, NAME_TAKEN, FIELD_CLEARED, CATEGORY_ARCHIVED. */
export async function restoreField(categoryId, fieldKey) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Restoring fields')
  await http.post(fieldAt(categoryId, fieldKey, '/restore'))
}

/**
 * GET {base}/:field/clear-preview?page=&pageSize= → the values a clear would remove:
 * { items: [{ id, code, name, value, valueEmployee }], total, pageSize }. valueEmployee: { code, name } of the
 * employee an employee reference points at, otherwise null. 409 NOT_ARCHIVED; 404 once it is cleared.
 */
export async function previewFieldClear(categoryId, fieldKey, { page = 1, pageSize = 10 } = {}, signal) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Clearing fields')
  const { data, meta } = await http.get(`${fieldAt(categoryId, fieldKey, '/clear-preview')}${toQueryString({ page, pageSize })}`, { signal })
  return {
    items: data.items.map((item) => ({ id: item.recordId ?? item.employeeId, code: item.employeeCode, name: item.name, value: item.value, valueEmployee: item.valueEmployee ?? null })),
    total: meta.total,
    pageSize,
  }
}

/**
 * POST {base}/:field/clear { confirm: true } → { clearedCount }. PERMANENT: removes the value from every
 * employee or record, deletes the files of an upload field, and the field can't be restored. Call it only
 * after the administrator has confirmed. 409 NOT_ARCHIVED; 503 if it is too large (nothing changed).
 */
export async function clearField(categoryId, fieldKey) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Clearing fields')
  const { data } = await http.post(fieldAt(categoryId, fieldKey, '/clear'), { confirm: true })
  return { clearedCount: data.clearedCount }
}

const CATEGORY_NAME_TAKEN = { nameTaken: 'Another category already uses this name.' }

/** POST /collection-categories { key, label } → 201 { data: { id, key, label } }. */
export async function createCollectionCategory({ key, label }) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Adding collection categories')
  return send(() => http.post('/collection-categories', { key, label }), CATEGORY_NAME_TAKEN)
}

/** PATCH /collection-categories/:id { label }; the key can't change. 409 NAME_TAKEN, ALREADY_ARCHIVED. */
export async function renameCollectionCategory(id, label) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Renaming collection categories')
  return send(() => http.patch(categoryAt(id), { label }), CATEGORY_NAME_TAKEN)
}

/** GET /collection-categories?archived=true&page=&pageSize= → { items: [{ id, key, label, archivedAt, archivedBy }], total, pageSize } */
export async function listArchivedCategories({ page = 1, pageSize = 25 } = {}, signal) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Archived categories')
  const { data, meta } = await http.get(`/collection-categories${toQueryString({ archived: true, page, pageSize })}`, { signal })
  return { items: data.map((item) => ({ id: item.id, key: item.key, label: item.label, archivedAt: item.archivedAt, archivedBy: item.archivedBy?.name ?? null })), total: meta.total, pageSize }
}

/** POST /collection-categories/:id/archive?preview=true, which changes nothing → { alreadyArchived, activeFields, records }. */
export async function previewCategoryArchive(id, signal) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Archiving collection categories')
  const { data } = await http.post(categoryAt(id, '/archive?preview=true'), undefined, { signal })
  return { alreadyArchived: wasArchived(data), activeFields: data.effects.activeFields, records: data.effects.records }
}

/** POST /collection-categories/:id/archive; 409 ALREADY_ARCHIVED. Its fields and records keep their own state. */
export async function archiveCategory(id) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Archiving collection categories')
  await http.post(categoryAt(id, '/archive'))
}

/** POST /collection-categories/:id/restore; 409 NOT_ARCHIVED, NAME_TAKEN. */
export async function restoreCategory(id) {
  if (!FIELD_EDITING_AVAILABLE) return endpointUnavailable('Restoring collection categories')
  await http.post(categoryAt(id, '/restore'))
}
