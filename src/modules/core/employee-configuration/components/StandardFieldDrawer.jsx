/**
 * Purpose: Edit drawer for a standard employee field (V4.1 "Edit standard field"): the fixed field
 * name and type, the tenant's display label and a live preview. Saving sends only the label and
 * stays disabled, with the reason shown, until the backend allows renaming standard fields.
 */
import { Info } from 'lucide-react'
import { useState } from 'react'
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { FIELD_LIMITS, fileSettingsFromConfig, STANDARD_LABEL_EDITING_AVAILABLE, updateStandardFieldLabel } from '../fieldConfiguration.api.js'
import { FieldPreview } from './FieldPreview.jsx'

export const STANDARD_LABEL_REASON =
  "Display labels for standard fields can't be saved yet: the backend keeps them fixed in this version. Saving turns on once the backend allows it."

/**
 * @param {{ field: object, takenLabels: string[], onClose: () => void, onSaved: (label: string) => void }} props
 *   takenLabels: lowercase labels of every other employee field.
 */
export function StandardFieldDrawer({ field, takenLabels, onClose, onSaved }) {
  const [label, setLabel] = useState(field.label)
  const [error, setError] = useState()
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const blocked = !STANDARD_LABEL_EDITING_AVAILABLE

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting || blocked) return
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
      submitDisabled={blocked}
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
      {blocked && (
        <p role="note" className="mb-[18px] flex items-start gap-2 rounded-md border border-line bg-canvas p-3 text-xs text-ink-2">
          <Info aria-hidden="true" size={15} className="mt-px shrink-0 text-ink-3" />
          {STANDARD_LABEL_REASON}
        </p>
      )}
      <FieldPreview label={label} type={field.type} options={field.options.map((option) => ({ label: option.label, isActive: option.active }))} fileSettings={fileSettingsFromConfig(field.fileUploadConfig)} />
    </Drawer>
  )
}
