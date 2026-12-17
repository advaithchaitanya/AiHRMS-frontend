/**
 * Purpose: Add/edit department drawer: name, description, optional parent department (excluding
 * itself and its descendants so no cycle can be chosen) and head of department, an active employee.
 * Editing sends only what changed. Keeps the draft and shows server field errors when saving fails;
 * reports success only after the server confirms.
 */
import { useState } from 'react'
import { isUnavailable } from '../../../shared/api/apiError.js'
import { EmployeePicker } from '../../../shared/domain/employee/components/EmployeePicker.jsx'
import { collectDescendantIds, lookupDepartments } from '../../../shared/domain/organization/organizationLookup.api.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../shared/ui/inputs/Select.jsx'
import { Textarea } from '../../../shared/ui/inputs/Textarea.jsx'
import { LoadFailed } from '../components/LoadFailed.jsx'
import { SaveError } from '../components/SaveError.jsx'
import { createDepartment, DEPARTMENT_LIMITS, updateDepartment } from './departments.api.js'

function initialValues(department) {
  return { name: department?.name ?? '', description: department?.description ?? '', parentId: department?.parent?.id ?? '', head: department?.head ?? null }
}

/** What is sent: text trimmed, empty = null. */
const toRequest = (values) => ({ name: values.name.trim(), description: values.description.trim() || null, parentId: values.parentId || null, headId: values.head?.id ?? null })

/** @param {{ department: object|null, onClose: () => void, onReload: () => void, onSaved: (department: object, editing: boolean) => void }} props */
export function DepartmentForm({ department, onClose, onReload, onSaved }) {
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
  else if (lookup.error) parentHelp = isUnavailable(lookup.error) ? "The department list isn't available yet, so a parent can't be chosen." : <LoadFailed what="The departments" onRetry={lookup.reload} />

  const set = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const request = toRequest(values)
    const nextErrors = {}
    if (!request.name) nextErrors.name = 'Enter a department name.'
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
      const saved = editing ? await updateDepartment(department.id, changes) : await createDepartment(changes)
      onSaved(saved, editing)
    } catch (error) {
      const fields = error?.fieldErrors ?? {}
      setErrors({ name: fields.name, description: fields.description, parentId: fields.parent_department_id, head: fields.head_of_department_id })
      setFormError(error)
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title={editing ? 'Edit department' : 'Add department'}
      description="Configure a department in your organization."
      submitLabel={editing ? 'Save changes' : 'Add department'}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={dirty}
      error={formError && <SaveError error={formError} onReload={onReload} />}
    >
      <Input label="Department name" required value={values.name} onChange={set('name')} maxLength={DEPARTMENT_LIMITS.name} placeholder="e.g. Engineering" error={errors.name} data-autofocus />
      <Textarea label="Description" value={values.description} onChange={set('description')} maxLength={DEPARTMENT_LIMITS.description} placeholder="Enter description" error={errors.description} />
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
      <EmployeePicker
        label="Head of department"
        value={values.head}
        onChange={(head) => setValues((current) => ({ ...current, head }))}
        help="Optional. Only active employees can be chosen."
        error={errors.head}
      />
    </Drawer>
  )
}
