/**
 * Purpose: Add/edit drawer for a custom employee field or a collection field (V4.1 field editor):
 * label, type (chosen on creation only, limited to types with a free slot), options for select
 * types, file settings for upload fields and a live preview. Validates like the backend, keeps the
 * draft and shows server errors on failure, and asks before saving a change that affects existing
 * values. File upload fields can be designed here, but saving one waits for backend support.
 */
import { Info } from 'lucide-react'
import { useState } from 'react'
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../../shared/ui/inputs/Select.jsx'
import { ConfirmDialog } from '../../../../shared/ui/overlays/ConfirmDialog.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import {
  acknowledgementDetails,
  createCollectionField,
  createEmployeeField,
  CREATABLE_TYPES,
  FIELD_LIMITS,
  FILE_FIELD_CREATION_AVAILABLE,
  fileSettingsFromConfig,
  needsExistingDataAcknowledgement,
  takesOptions,
  updateCollectionField,
  updateEmployeeField,
  validateFileSettings,
} from '../fieldConfiguration.api.js'
import { FieldPreview } from './FieldPreview.jsx'
import { FileUploadSettings } from './FileUploadSettings.jsx'
import { existingOptionRows, newOptionRow, OptionsEditor } from './OptionsEditor.jsx'

const typeName = (type) => (type === 'EMPLOYEE' ? 'Employee reference' : fieldTypeLabel(type))
const snapshot = (values) =>
  JSON.stringify([values.label, values.type, values.options.map((row) => [row.key, row.label, row.isActive]), values.type === 'FILE_UPLOAD' && values.fileSettings])

export const FILE_FIELD_REASON =
  "File upload fields can't be saved yet: the backend doesn't accept the file upload type or store files in this version. You can design the field now; saving turns on once the backend supports it."

function slotFull(capacity, type) {
  const slot = capacity?.find((item) => item.type === type)
  return Boolean(slot) && slot.used >= slot.total
}

function initialValues(field, types, capacity) {
  if (field) return { label: field.label, type: field.type, options: existingOptionRows(field.options), fileSettings: fileSettingsFromConfig(field.fileUploadConfig) }
  const type = types.find((item) => !slotFull(capacity, item)) ?? ''
  return { label: '', type, options: takesOptions(type) ? [newOptionRow()] : [], fileSettings: fileSettingsFromConfig(null) }
}

function validate(values, { editing, takenLabels }) {
  const errors = {}
  const label = values.label.trim()
  if (!label) errors.label = 'Enter a field label.'
  else if (label.length > FIELD_LIMITS.label) errors.label = `Use at most ${FIELD_LIMITS.label} characters.`
  else if (takenLabels.includes(label.toLowerCase())) errors.label = 'Another field already uses this label.'
  if (!editing && !values.type) errors.type = 'Choose a field type.'
  if (!editing && values.type === 'FILE_UPLOAD') {
    const fileErrors = validateFileSettings(values.fileSettings)
    if (Object.keys(fileErrors).length) errors.file = fileErrors
  }

  if (takesOptions(values.type)) {
    const rows = values.options.filter((row) => row.existing || row.label.trim())
    const active = rows.filter((row) => row.isActive).map((row) => row.label.trim().toLowerCase())
    if (rows.some((row) => row.existing && !row.label.trim())) errors.options = 'Saved options need a name. Deactivate an option instead of clearing it.'
    else if (active.length === 0) errors.options = 'Add at least one active option.'
    else if (new Set(active).size !== active.length) errors.options = 'Each active option needs a different name.'
    else if (rows.length > FIELD_LIMITS.options) errors.options = `Use at most ${FIELD_LIMITS.options} options.`
  }
  return errors
}

function acknowledgementText({ affectedCount, labelChanged, changedOptionsInUse }, noun) {
  const count = `${affectedCount} ${affectedCount === 1 ? noun.one : noun.many}`
  if (labelChanged && changedOptionsInUse.length === 0) return `${count} already ${affectedCount === 1 ? 'has' : 'have'} a value for this field. The values are kept and will appear under the new label.`
  return `${count} use options you renamed or deactivated. Their answers are kept and will show the new option name, or be marked as an inactive option.`
}

/**
 * @param {{ scope: 'employee'|'collection', field: object|null, categoryId?: string, categoryLabel?: string,
 *           capacity: { type: string, used: number, total: number }[], takenLabels: string[],
 *           onClose: () => void, onSaved: (label: string, editing: boolean) => void }} props
 *   takenLabels: lowercase labels of the other active fields in the same scope.
 */
export function FieldEditorDrawer({ scope, field, categoryId, categoryLabel, capacity, takenLabels, onClose, onSaved }) {
  const editing = Boolean(field)
  const types = CREATABLE_TYPES[scope]
  const [initial] = useState(() => initialValues(field, types, capacity))
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [acknowledgement, setAcknowledgement] = useState(null)

  const noun = scope === 'employee' ? { one: 'employee', many: 'employees' } : { one: 'record', many: 'records' }
  const typeOptions = types.map((type) => {
    const full = slotFull(capacity, type)
    return { value: type, label: full ? `${typeName(type)} (all slots used)` : typeName(type), disabled: full }
  })
  const allFull = typeOptions.every((option) => option.disabled)
  const fileBlocked = !editing && values.type === 'FILE_UPLOAD' && !FILE_FIELD_CREATION_AVAILABLE

  function setType(type) {
    setValues((current) => ({ ...current, type, options: takesOptions(type) && current.options.length === 0 ? [newOptionRow()] : current.options }))
    setErrors((current) => ({ ...current, type: undefined, options: undefined }))
  }

  function payload() {
    const rows = takesOptions(values.type) ? values.options.filter((row) => row.existing || row.label.trim()) : []
    return {
      type: values.type,
      label: values.label.trim(),
      options: rows.map((row) => ({ key: row.key, label: row.label.trim(), isActive: row.isActive })),
      fileSettings: values.fileSettings,
    }
  }

  async function save({ acknowledgeExistingData = false } = {}) {
    setSubmitting(true)
    setFormError(null)
    const body = payload()
    try {
      if (scope === 'employee') {
        if (editing) await updateEmployeeField(field.id, body, { acknowledgeExistingData })
        else await createEmployeeField(body)
      } else if (editing) await updateCollectionField(categoryId, field.id, body, { acknowledgeExistingData })
      else await createCollectionField(categoryId, body)
      onSaved(body.label, editing)
    } catch (error) {
      setSubmitting(false)
      if (needsExistingDataAcknowledgement(error)) {
        setAcknowledgement(acknowledgementDetails(error))
        return
      }
      setErrors(error?.formFieldErrors ?? {})
      setFormError(error?.message || "The field couldn't be saved. Try again.")
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (submitting || fileBlocked) return
    const nextErrors = validate(values, { editing, takenLabels })
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length === 0) save()
  }

  const where = scope === 'employee' ? 'employee profiles' : `${categoryLabel ?? 'this category'} records`

  return (
    <>
      <Drawer
        title={editing ? 'Edit field' : scope === 'employee' ? 'Add custom field' : 'Add collection field'}
        description={editing ? `Change how this field appears in ${where}.` : `Define a new field for ${where}.`}
        submitLabel={editing ? 'Save changes' : 'Create field'}
        onClose={onClose}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitDisabled={fileBlocked}
        dirty={snapshot(values) !== snapshot(initial)}
        error={formError}
      >
        <Input
          label="Field label"
          required
          value={values.label}
          maxLength={FIELD_LIMITS.label}
          placeholder="e.g. Blood group"
          error={errors.label}
          onChange={(event) => {
            setValues((current) => ({ ...current, label: event.target.value }))
            setErrors((current) => ({ ...current, label: undefined }))
          }}
          data-autofocus
        />
        {editing ? (
          <Input label="Field type" value={typeName(field.type)} disabled help="The type can't be changed after a field is created." />
        ) : (
          <Select
            label="Field type"
            required
            value={values.type}
            options={typeOptions}
            emptyLabel={allFull ? 'No free slots' : undefined}
            disabled={allFull}
            error={errors.type}
            help={
              allFull
                ? 'Every field type is at its limit. Archive or clear a field to free a slot.'
                : scope === 'collection'
                  ? 'Collection fields can’t reference employees.'
                  : undefined
            }
            onChange={(event) => setType(event.target.value)}
          />
        )}
        {takesOptions(values.type) && (
          <OptionsEditor
            rows={values.options}
            error={errors.options}
            onChange={(options) => {
              setValues((current) => ({ ...current, options }))
              setErrors((current) => ({ ...current, options: undefined }))
            }}
          />
        )}
        {values.type === 'FILE_UPLOAD' && (
          <>
            <FileUploadSettings
              value={values.fileSettings}
              errors={errors.file}
              disabled={editing}
              onChange={(fileSettings) => {
                setValues((current) => ({ ...current, fileSettings }))
                setErrors((current) => ({ ...current, file: undefined }))
              }}
            />
            {editing && <p className="-mt-2 mb-[18px] text-xs text-ink-2">File settings can't be changed after the field is created.</p>}
          </>
        )}
        {fileBlocked && (
          <p role="note" className="mb-[18px] flex items-start gap-2 rounded-md border border-line bg-canvas p-3 text-xs text-ink-2">
            <Info aria-hidden="true" size={15} className="mt-px shrink-0 text-ink-3" />
            {FILE_FIELD_REASON}
          </p>
        )}
        {values.type && <FieldPreview label={values.label} type={values.type} options={values.options} fileSettings={values.fileSettings} />}
      </Drawer>

      {acknowledgement && (
        <ConfirmDialog
          title="Save changes to a field in use?"
          description={acknowledgementText(acknowledgement, noun)}
          confirmLabel="Save anyway"
          cancelLabel="Keep editing"
          onCancel={() => setAcknowledgement(null)}
          onConfirm={() => {
            setAcknowledgement(null)
            save({ acknowledgeExistingData: true })
          }}
        />
      )}
    </>
  )
}
