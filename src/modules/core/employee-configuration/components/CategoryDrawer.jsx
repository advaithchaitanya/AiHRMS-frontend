/**
 * Purpose: Add collection category drawer: a name and a permanent key. The key is suggested from the
 * name until the admin edits it, and can never be changed or reused once created.
 */
import { useState } from 'react'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { CATEGORY_KEY_PATTERN, createCollectionCategory, deriveCategoryKey, FIELD_LIMITS } from '../fieldConfiguration.api.js'

/**
 * @param {{ takenLabels: string[], onClose: () => void, onSaved: (category: { id: string|null, label: string }) => void }} props
 *   takenLabels: lowercase names of the active categories.
 */
export function CategoryDrawer({ takenLabels, onClose, onSaved }) {
  const [label, setLabel] = useState('')
  const [key, setKey] = useState('')
  const [keyEdited, setKeyEdited] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const effectiveKey = keyEdited ? key : deriveCategoryKey(label)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const name = label.trim()
    const nextErrors = {}
    if (!name) nextErrors.label = 'Enter a category name.'
    else if (name.length > FIELD_LIMITS.label) nextErrors.label = `Use at most ${FIELD_LIMITS.label} characters.`
    else if (takenLabels.includes(name.toLowerCase())) nextErrors.label = 'Another category already uses this name.'
    if (!CATEGORY_KEY_PATTERN.test(effectiveKey)) nextErrors.key = 'Start with a capital letter, then use only A–Z, 0–9 and underscores (up to 100).'
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const created = await createCollectionCategory({ key: effectiveKey, label: name })
      onSaved({ id: created?.id ?? null, label: name })
    } catch (error) {
      setErrors(error?.formFieldErrors ?? {})
      setFormError(error?.message || "The category couldn't be created. Try again.")
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title="Add category"
      description="Create a category for repeating employee information, such as education or certifications."
      submitLabel="Create category"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={label !== '' || key !== ''}
      error={formError}
    >
      <Input
        label="Category name"
        required
        value={label}
        maxLength={FIELD_LIMITS.label}
        placeholder="e.g. Certifications"
        error={errors.label}
        onChange={(event) => {
          setLabel(event.target.value)
          setErrors((current) => ({ ...current, label: undefined }))
        }}
        data-autofocus
      />
      <Input
        label="Key"
        required
        value={effectiveKey}
        maxLength={FIELD_LIMITS.categoryKey}
        spellCheck={false}
        autoComplete="off"
        placeholder="e.g. CERTIFICATIONS"
        error={errors.key}
        help="A permanent identifier used by integrations. It can't be changed later, and a key is never reused, even after the category is archived."
        onChange={(event) => {
          setKeyEdited(true)
          setKey(event.target.value.toUpperCase())
          setErrors((current) => ({ ...current, key: undefined }))
        }}
      />
    </Drawer>
  )
}
