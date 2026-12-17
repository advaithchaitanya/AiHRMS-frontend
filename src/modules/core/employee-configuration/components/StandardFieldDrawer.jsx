/**
 * Purpose: Edit drawer for a standard employee field (V4.1 "Edit standard field"): the fixed field
 * name and type, the tenant's display label and a live preview. Saving sends only the label.
 * Not offered while STANDARD_LABEL_EDITING_AVAILABLE is false.
 */
import { useState } from 'react'
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { FIELD_LIMITS, fileSettingsFromConfig, updateStandardFieldLabel } from '../fieldConfiguration.api.js'
import { FieldPreview } from './FieldPreview.jsx'

/**
 * @param {{ field: object, takenLabels: string[], onClose: () => void, onSaved: (label: string) => void }} props
 *   takenLabels: lowercase labels of every other employee field.
 */
export function StandardFieldDrawer({ field, takenLabels, onClose, onSaved }) {
  const [label, setLabel] = useState(field.label)
  const [error, setError] = useState()
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const next = label.trim()
    let message
    if (!next) message = 'Enter a display label.'
    else if (next.length > FIELD_LIMITS.label) message = `Use at most ${FIELD_LIMITS.label} characters.`
    else if (takenLabels.includes(next.toLowerCase())) message = 'Another field already uses this label.'
    setError(message)
    setFormError(null)
    if (message) return
    if (next === field.label) return onClose()

    setSubmitting(true)
    try {
      await updateStandardFieldLabel(field.id, next)
      onSaved(next)
    } catch (failure) {
      setSubmitting(false)
      setError(failure?.formFieldErrors?.label)
      setFormError(failure?.message || "The label couldn't be saved. Try again.")
    }
  }

  return (
    <Drawer
      title="Edit standard field"
      description="Customize the display label for this standard field."
      submitLabel="Save changes"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={label !== field.label}
      error={formError}
    >
      <Input label="Standard field" value={field.defaultLabel ?? field.label} disabled />
      <Input
        label="Display label"
        required
        value={label}
        maxLength={FIELD_LIMITS.label}
        placeholder={field.defaultLabel ?? undefined}
        error={error}
        help="Shown on employee profiles, forms and the directory."
        onChange={(event) => {
          setLabel(event.target.value)
          setError(undefined)
        }}
        data-autofocus
      />
      <Input label="Field type" value={fieldTypeLabel(field.type, field.kind)} disabled help="Standard field types are fixed." />
      <FieldPreview label={label} type={field.type} options={field.options.map((option) => ({ label: option.label, isActive: option.active }))} fileSettings={fileSettingsFromConfig(field.fileUploadConfig)} />
    </Drawer>
  )
}
