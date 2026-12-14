/**
 * Purpose: Add/edit designation drawer: name, description and an optional associated department.
 * Keeps the draft and shows server field errors when saving fails.
 */
import { useState } from 'react'
import { isUnavailable } from '../../../shared/api/apiError.js'
import { lookupDepartments } from '../../../shared/domain/organization/organizationLookup.api.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../shared/ui/inputs/Select.jsx'
import { Textarea } from '../../../shared/ui/inputs/Textarea.jsx'
import { createDesignation, DESIGNATION_LIMITS, updateDesignation } from './designations.api.js'

function initialValues(designation) {
  return { name: designation?.name ?? '', description: designation?.description ?? '', departmentId: designation?.department?.id ?? '' }
}

/** @param {{ designation: object|null, onClose: () => void, onSaved: (designation: object, editing: boolean) => void }} props */
export function DesignationForm({ designation, onClose, onSaved }) {
  const editing = Boolean(designation)
  const [initial] = useState(() => initialValues(designation))
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const lookup = useApiQuery((signal) => lookupDepartments(signal), ['departments-lookup'])

  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const departmentOptions = (lookup.data ?? []).map((item) => ({ value: item.id, label: item.name }))
  if (designation?.department && !departmentOptions.some((option) => option.value === designation.department.id)) {
    departmentOptions.unshift({ value: designation.department.id, label: designation.department.name })
  }

  let departmentHelp = 'Optional. A designation can be used across departments.'
  if (lookup.loading) departmentHelp = 'Loading departments…'
  else if (lookup.error) departmentHelp = isUnavailable(lookup.error) ? "The department list isn't available yet, so a department can't be chosen." : "Departments couldn't be loaded."

  const set = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const name = values.name.trim()
    const nextErrors = {}
    if (!name) nextErrors.name = 'Enter a designation name.'
    else if (name.length > DESIGNATION_LIMITS.name) nextErrors.name = `Use at most ${DESIGNATION_LIMITS.name} characters.`
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    const payload = { name, description: values.description.trim() || null, departmentId: values.departmentId || null }
    try {
      const saved = editing ? await updateDesignation(designation.id, payload) : await createDesignation(payload)
      onSaved(saved, editing)
    } catch (error) {
      const fields = error?.fieldErrors ?? {}
      setErrors({ name: fields.name, description: fields.description, departmentId: fields.department_id })
      setFormError(error?.message || "The designation couldn't be saved. Try again.")
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title={editing ? 'Edit designation' : 'Add designation'}
      description="Configure a job title for your organization."
      submitLabel={editing ? 'Save changes' : 'Create designation'}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={dirty}
      error={formError}
    >
      <Input label="Designation name" required value={values.name} onChange={set('name')} maxLength={DESIGNATION_LIMITS.name} placeholder="e.g. Software Engineer" error={errors.name} data-autofocus />
      <Textarea label="Description" value={values.description} onChange={set('description')} placeholder="Enter description" error={errors.description} />
      <Select
        label="Department (optional)"
        value={values.departmentId}
        onChange={set('departmentId')}
        emptyLabel="None — Unassigned"
        options={departmentOptions}
        disabled={Boolean(lookup.error) && !designation?.department}
        help={departmentHelp}
        error={errors.departmentId}
      />
    </Drawer>
  )
}
