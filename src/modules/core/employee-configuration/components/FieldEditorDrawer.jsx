/**
 * Purpose: Add/edit drawer for a custom employee field or a collection field (V4.1 field editor):
 * label, type (chosen on creation only, limited to types with a free slot), options for select
 * types, file settings for upload fields and a live preview. Validates like the backend, keeps the
 * draft and shows server errors on failure, and asks before saving a change that affects existing
 * values.
 */
import { useState } from 'react'
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'
import { useFocusInvalid } from '../../../../shared/hooks/useFocusInvalid.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../../shared/ui/inputs/Select.jsx'
import { ConfirmDialog } from '../../../../shared/ui/overlays/ConfirmDialog.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { SaveError } from '../../components/SaveError.jsx'
import {
  acknowledgementDetails,
  createField,
  CREATABLE_TYPES,
  FIELD_LIMITS,
  fileSettingsFromConfig,
  needsExistingDataAcknowledgement,
  takesOptions,
  updateField,
  validateFileSettings,
} from '../fieldConfiguration.api.js'
import { FieldPreview } from './FieldPreview.jsx'
import { FileUploadSettings } from './FileUploadSettings.jsx'
import { existingOptionRows, newOptionRow, OptionsEditor } from './OptionsEditor.jsx'

const typeName = (type) => (type === 'EMPLOYEE' ? 'Employee reference' : fieldTypeLabel(type))
const snapshot = (values) =>
  JSON.stringify([values.label, values.type, values.options.map((row) => [row.key, row.label, row.isActive]), values.type === 'FILE_UPLOAD' && values.fileSettings])

const optionList = (rows) => rows.map((row) => ({ key: row.key, label: row.label.trim(), isActive: row.isActive }))

function slotFull(capacity, type) {
  const slot = capacity?.find((item) => item.type === type)
  return Boolean(slot) && slot.used >= slot.total
}

function initialValues(field) {
  if (field) return { label: field.label, type: field.type, options: existingOptionRows(field.options), fileSettings: fileSettingsFromConfig(field.fileUploadConfig) }
  return { label: '', type: '', options: [], fileSettings: fileSettingsFromConfig(null) }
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
 * @param {{ field: object|null, categoryId: string|null, categoryLabel?: string,
 *           capacity: { type: string, used: number, total: number }[], takenLabels: string[],
 *           onClose: () => void, onReload: () => void, onSaved: (label: string, editing: boolean) => void }} props
 *   field: null when adding. categoryId: null for an employee field.
 *   takenLabels: lowercase labels of the other active fields in the same scope.
 */
export function FieldEditorDrawer({ field, categoryId, categoryLabel, capacity, takenLabels, onClose, onReload, onSaved }) {
  const scope = categoryId ? 'collection' : 'employee'
  const editing = Boolean(field)
  const types = CREATABLE_TYPES[scope]
  const [initial] = useState(() => initialValues(field))
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const bodyRef = useFocusInvalid(formError)
  const [submitting, setSubmitting] = useState(false)
  const [acknowledgement, setAcknowledgement] = useState(null)

  const noun = scope === 'employee' ? { one: 'employee', many: 'employees' } : { one: 'record', many: 'records' }
  const typeOptions = types.map((type) => {
    const full = slotFull(capacity, type)
    return { value: type, label: full ? `${typeName(type)} (all slots used)` : typeName(type), disabled: full }
  })
  const allFull = typeOptions.every((option) => option.disabled)

  function setType(type) {
    setValues((current) => ({ ...current, type, options: takesOptions(type) && current.options.length === 0 ? [newOptionRow()] : current.options }))
    setErrors((current) => ({ ...current, type: undefined, options: undefined }))
  }

  const label = values.label.trim()
  const options = optionList(values.options.filter((row) => row.existing || row.label.trim()))

  /** Only what is different from the field as it was opened. */
  function changes() {
    const optionsChanged = takesOptions(values.type) && JSON.stringify(options) !== JSON.stringify(optionList(initial.options))
    return { ...(label !== field.label && { label }), ...(optionsChanged && { options }) }
  }

  async function save({ acknowledgeExistingData = false } = {}) {
    setSubmitting(true)
    setFormError(null)
    try {
      if (editing) await updateField(categoryId, field, changes(), { acknowledgeExistingData })
      else await createField(categoryId, { type: values.type, label, options, fileSettings: values.fileSettings })
      onSaved(label, editing)
    } catch (error) {
      setSubmitting(false)
      if (needsExistingDataAcknowledgement(error)) {
        setAcknowledgement(acknowledgementDetails(error))
        return
      }
      setErrors(error?.formFieldErrors ?? {})
      setFormError({ line: <SaveError error={error} onReload={onReload} /> })
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validate(values, { editing, takenLabels })
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) {
      setFormError({ line: 'Check the marked fields.' })
      return
    }
    if (editing && Object.keys(changes()).length === 0) onClose()
    else save()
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
        dirty={snapshot(values) !== snapshot(initial)}
        error={formError?.line}
      >
        <div ref={bodyRef}>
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
              emptyLabel={allFull ? 'No free slots' : 'Choose a type'}
              disabled={allFull}
              error={errors.type}
              help={
                allFull
                  ? 'Every field type is at its limit. To free a slot, archive a field and then clear it.'
                  : typeOptions.some((option) => option.disabled)
                    ? 'An archived field keeps its slot until it is cleared.'
                    : `The type can't be changed later.${scope === 'collection' ? ' Collection fields can’t reference employees.' : ''}`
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
          {values.type && <FieldPreview label={values.label} type={values.type} options={values.options} fileSettings={values.fileSettings} />}
        </div>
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
