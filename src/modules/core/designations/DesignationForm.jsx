/**
 * Purpose: Add/edit designation drawer: name and description. Designations are company-wide (not tied to a department).
 * Editing sends only what changed. Keeps the draft and shows server field errors when saving fails.
 */
import { useState } from 'react'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Textarea } from '../../../shared/ui/inputs/Textarea.jsx'
import { SaveError } from '../components/SaveError.jsx'
import { createDesignation, DESIGNATION_LIMITS, updateDesignation } from './designations.api.js'

function initialValues(designation) {
  return { name: designation?.name ?? '', description: designation?.description ?? '' }
}

/** What is sent: text trimmed, empty = null. */
const toRequest = (values) => ({ name: values.name.trim(), description: values.description.trim() || null })

/** @param {{ designation: object|null, onClose: () => void, onReload: () => void, onSaved: (designation: object, editing: boolean) => void }} props */
export function DesignationForm({ designation, onClose, onReload, onSaved }) {
  const editing = Boolean(designation)
  const [initial] = useState(() => initialValues(designation))
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const dirty = JSON.stringify(values) !== JSON.stringify(initial)

  const set = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const request = toRequest(values)
    const nextErrors = {}
    if (!request.name) nextErrors.name = 'Enter a designation name.'
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) return

    const before = toRequest(initial)
    const changes = Object.fromEntries(Object.entries(request).filter(([key, value]) => !editing || value !== before[key]))
    if (Object.keys(changes).length === 0) {
      onClose() // nothing to save
      return
    }

    setSubmitting(true)
    try {
      const saved = editing ? await updateDesignation(designation.id, changes) : await createDesignation(changes)
      onSaved(saved, editing)
    } catch (error) {
      const fields = error?.fieldErrors ?? {}
      setErrors({ name: fields.name, description: fields.description })
      setFormError(error)
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title={editing ? 'Edit designation' : 'Add designation'}
      description="Configure a job title for your organization."
      submitLabel={editing ? 'Save changes' : 'Add designation'}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={dirty}
      error={formError && <SaveError error={formError} onReload={onReload} />}
    >
      <Input label="Designation name" required value={values.name} onChange={set('name')} maxLength={DESIGNATION_LIMITS.name} placeholder="e.g. Software Engineer" error={errors.name} data-autofocus />
      <Textarea label="Description" value={values.description} onChange={set('description')} maxLength={DESIGNATION_LIMITS.description} placeholder="Enter description" error={errors.description} />
    </Drawer>
  )
}
