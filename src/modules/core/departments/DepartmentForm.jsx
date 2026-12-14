/**
 * Purpose: Add/edit department drawer: name, description, optional parent department (excluding
 * itself and its descendants so no cycle can be chosen) and head of department. Keeps the draft
 * and shows server field errors when saving fails; reports success only after the server confirms.
 */
import { useState } from 'react'
import { isUnavailable } from '../../../shared/api/apiError.js'
import { EMPLOYEE_LOOKUP_AVAILABLE } from '../../../shared/domain/employee/employeeLookup.api.js'
import { collectDescendantIds, lookupDepartments } from '../../../shared/domain/organization/organizationLookup.api.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../shared/ui/inputs/Select.jsx'
import { Textarea } from '../../../shared/ui/inputs/Textarea.jsx'
import { formatPersonName } from '../../../shared/utils/getInitials.js'
import { createDepartment, DEPARTMENT_LIMITS, updateDepartment } from './departments.api.js'

function initialValues(department) {
  return { name: department?.name ?? '', description: department?.description ?? '', parentId: department?.parent?.id ?? '' }
}

/** @param {{ department: object|null, onClose: () => void, onSaved: (department: object) => void }} props */
export function DepartmentForm({ department, onClose, onSaved }) {
  const editing = Boolean(department)
  const [initial] = useState(() => initialValues(department))
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const lookup = useApiQuery((signal) => lookupDepartments(signal), ['departments-lookup'])

  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const blocked = editing ? collectDescendantIds(lookup.data ?? [], department.id) : new Set()
  const parentOptions = (lookup.data ?? []).filter((item) => !blocked.has(item.id)).map((item) => ({ value: item.id, label: item.name }))

  // Keep an existing parent visible even if the lookup cannot be loaded.
  if (department?.parent && !parentOptions.some((option) => option.value === department.parent.id)) {
    parentOptions.unshift({ value: department.parent.id, label: department.parent.name })
  }

  let parentHelp
  if (lookup.loading) parentHelp = 'Loading departments…'
  else if (lookup.error) parentHelp = isUnavailable(lookup.error) ? "The department list isn't available yet, so a parent can't be chosen." : "Departments couldn't be loaded."

  const set = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const name = values.name.trim()
    const nextErrors = {}
    if (!name) nextErrors.name = 'Enter a department name.'
    else if (name.length > DEPARTMENT_LIMITS.name) nextErrors.name = `Use at most ${DEPARTMENT_LIMITS.name} characters.`
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    const payload = { name, description: values.description.trim() || null, parentId: values.parentId || null }
    try {
      const saved = editing ? await updateDepartment(department.id, payload) : await createDepartment(payload)
      onSaved(saved, editing)
    } catch (error) {
      const fields = error?.fieldErrors ?? {}
      setErrors({ name: fields.name, description: fields.description, parentId: fields.parent_department_id })
      setFormError(error?.message || "The department couldn't be saved. Try again.")
      setSubmitting(false)
    }
  }

  const headName = department?.head ? `${formatPersonName(department.head)}${department.head.code ? ` (${department.head.code})` : ''}` : ''

  return (
    <Drawer
      title={editing ? 'Edit department' : 'Add department'}
      description="Configure a department in your organization."
      submitLabel={editing ? 'Save changes' : 'Create department'}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={dirty}
      error={formError}
    >
      <Input label="Department name" required value={values.name} onChange={set('name')} maxLength={DEPARTMENT_LIMITS.name} placeholder="e.g. Engineering" error={errors.name} data-autofocus />
      <Textarea label="Description" value={values.description} onChange={set('description')} placeholder="Enter description" error={errors.description} />
      <Select
        label="Parent department"
        value={values.parentId}
        onChange={set('parentId')}
        emptyLabel="None — Top-level department"
        options={parentOptions}
        disabled={Boolean(lookup.error) && !department?.parent}
        help={parentHelp}
        error={errors.parentId}
      />
      <Input
        label="Head of department"
        disabled
        value={headName}
        placeholder={EMPLOYEE_LOOKUP_AVAILABLE ? 'Search employees' : 'Not assigned'}
        help={EMPLOYEE_LOOKUP_AVAILABLE ? undefined : "Employees can't be looked up yet, so the head of department can't be changed here."}
      />
    </Drawer>
  )
}
