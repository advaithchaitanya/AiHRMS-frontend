/**
 * Purpose: Adds or edits one collection record. Files are added once it is saved, except in a category with
 * nothing but file fields. Sends only what changed. If the record or a field changed meanwhile nothing is
 * saved, and the draft stays until the administrator chooses to reload.
 */
import { useState } from 'react'
import { FieldInput } from '../../../../shared/domain/fields/components/FieldInput.jsx'
import { changedValues, fieldProblems, isEditableField, toFormValue } from '../../../../shared/domain/fields/utils/fieldFormValues.js'
import { uploadProblem } from '../../../../shared/domain/fields/utils/fileRules.js'
import { useFocusInvalid } from '../../../../shared/hooks/useFocusInvalid.js'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { SaveError } from '../../components/SaveError.jsx'
import { createRecord, updateRecord } from './records.api.js'

/**
 * @param {{ employeeId: string, section: object, record: object|null, onClose: () => void, onReload: () => void, onSaved: () => void }} props
 *   record: null when adding.
 */
export function RecordDrawer({ employeeId, section, record, onClose, onReload, onSaved }) {
  // As it was when the drawer opened, so a reload behind it can't change what the edit started from.
  const [start] = useState(() => {
    const editable = section.fields.filter(isEditableField)
    const withoutFiles = editable.filter((field) => field.type !== 'FILE_UPLOAD')
    const fields = record || withoutFiles.length === 0 ? editable : withoutFiles
    return { record, fields, filesLater: fields.length < editable.length, values: Object.fromEntries(fields.map((field) => [field.id, toFormValue(field, record?.values[field.id])])) }
  })
  const [values, setValues] = useState(start.values)
  const [errors, setErrors] = useState({}) // by field id
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const bodyRef = useFocusInvalid(formError)

  const changes = changedValues(start.fields, values, start.values)
  const dirty = Object.keys(changes.values).length > 0

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const problems = fieldProblems(start.fields, values, start.values, event.currentTarget)
    setErrors(problems)
    setFormError(null)
    if (Object.keys(problems).length) {
      setFormError({ message: 'Check the marked fields.' })
      return
    }
    const tooMuch = uploadProblem(changes.values)
    if (tooMuch) {
      setFormError({ message: tooMuch })
      return
    }
    if (!dirty) {
      if (record) onClose()
      else setFormError({ message: 'Enter at least one value.' })
      return
    }
    setSubmitting(true)
    try {
      const at = { employeeId, categoryId: section.categoryId }
      if (record) await updateRecord(at, start.record, changes)
      else await createRecord(at, changes)
      onSaved()
    } catch (error) {
      setErrors(error?.fieldErrors ?? {})
      setFormError(error)
      setSubmitting(false)
    }
  }

  const stale = formError?.status === 404 || formError?.status === 409
  return (
    <Drawer
      title={record ? 'Edit record' : 'Add record'}
      description={record ? `Change this ${section.title} record. Empty a field to remove its value.` : `Add a record to ${section.title}.`}
      submitLabel={record ? 'Save changes' : 'Add record'}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={dirty}
      // "_" is a problem of the whole record, e.g. that no value would be left.
      error={formError && (errors._ ?? <SaveError error={formError} stale={stale} what="the records" onReload={onReload} />)}
    >
      <div ref={bodyRef}>
        {start.fields.map((field) => (
          <FieldInput
            key={field.id}
            field={field}
            value={values[field.id]}
            initialValue={start.values[field.id]}
            error={errors[field.id]}
            onChange={(value) => {
              setValues((current) => ({ ...current, [field.id]: value }))
              setErrors((current) => ({ ...current, [field.id]: undefined }))
            }}
          />
        ))}
      </div>
      {start.filesLater && <p className="text-xs text-ink-2">Save the record first, then edit it to add files.</p>}
    </Drawer>
  )
}
