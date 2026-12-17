/**
 * Purpose: Edit employee drawer: every configured field, grouped as on the profile. Sends only what
 * changed, new files included. If the employee or a field changed meanwhile nothing is saved, and the draft stays
 * until the administrator chooses to reload. The code and office email are sign-in names and stay fixed.
 */
import { useState } from 'react'
import { FieldInput } from '../../../../shared/domain/fields/components/FieldInput.jsx'
import { changedValues, fieldProblems, isEditableField, toFormValue } from '../../../../shared/domain/fields/utils/fieldFormValues.js'
import { uploadProblem } from '../../../../shared/domain/fields/utils/fileRules.js'
import { STANDARD_FIELD_KEYS as K } from '../../../../shared/domain/employee/constants/standardEmployeeFields.js'
import { BIRTH_DATE_MIN, birthDateMax, birthDateProblem, nameProblem } from '../../../../shared/domain/employee/employeeRules.js'
import { useFocusInvalid } from '../../../../shared/hooks/useFocusInvalid.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { SaveError } from '../../components/SaveError.jsx'
import { PlacementFields } from '../components/PlacementFields.jsx'
import { EMPLOYEE_LIMITS, updateEmployee } from '../employees.api.js'
import { employeeFieldValue } from '../utils/resolveProfileSections.js'

const FIXED = new Set([K.employeeCode, K.officeEmail])
// Can be changed but not emptied. An employee who never had one can still be edited.
const REQUIRED = new Set([K.firstName, K.lastName])
// What the type of a standard field doesn't say.
const RULES = { [K.firstName]: nameProblem, [K.middleName]: nameProblem, [K.lastName]: nameProblem, [K.dateOfBirth]: birthDateProblem }
// The API names these by column, the configuration by meaning.
const COLUMNS = { [K.department]: 'department_id', [K.designation]: 'designation_id', [K.manager]: 'manager_id' }
const columnOf = (id) => COLUMNS[id] ?? id

const isPlacement = (field) => field.id === K.department || field.id === K.designation
const isStandard = (field) => field.defaultLabel !== null

/** What the control of a standard field needs beyond its type. */
function standardProps(field) {
  if (!isStandard(field)) return {}
  if (field.id === K.dateOfBirth) return { min: BIRTH_DATE_MIN, max: birthDateMax() }
  if (field.id === K.manager) return { help: 'Only active employees can be chosen.' }
  return field.type === 'TEXT' ? { singleLine: true, maxLength: EMPLOYEE_LIMITS.name } : {}
}

/**
 * @param {{ profile: object, sections: object[], onClose: () => void, onReload: () => void, onSaved: () => void }} props
 *   sections: from resolveProfileSections().
 */
export function EditEmployeeDrawer({ profile, sections, onClose, onReload, onSaved }) {
  // As it was when the drawer opened, so a reload behind it can't change what the edit started from.
  const [start] = useState(() => {
    const groups = sections
      .filter((section) => section.type === 'fields')
      .map((section) => ({ ...section, fields: section.fields.filter((field) => FIXED.has(field.id) || isPlacement(field) || isEditableField(field)) }))
      .filter((section) => section.fields.length > 0)
    const editable = groups.flatMap((section) => section.fields).filter((field) => !FIXED.has(field.id) && !isPlacement(field))
    const values = Object.fromEntries(editable.map((field) => [field.id, toFormValue(field, employeeFieldValue(field, profile))]))
    const placement = { departmentId: profile.department?.id ?? '', designationId: profile.designation?.id ?? '' }
    return { profile, groups, editable, values, placement }
  })
  const [values, setValues] = useState(start.values)
  const [placement, setPlacement] = useState(start.placement)
  const [errors, setErrors] = useState({}) // by field id
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const bodyRef = useFocusInvalid(formError)

  const changes = getChanges()
  const dirty = Object.keys(changes.standard).length + Object.keys(changes.values).length > 0
  const labelOf = (id) => start.groups.flatMap((group) => group.fields).find((field) => field.id === id)?.label

  const isRequired = (field) => REQUIRED.has(field.id) && start.values[field.id] !== ''

  function change(id, value) {
    setValues((current) => ({ ...current, [id]: value }))
    setErrors((current) => ({ ...current, [id]: undefined }))
  }

  function validate(form) {
    const found = fieldProblems(start.editable, values, start.values, form)
    for (const field of start.editable) {
      if (isRequired(field) && !values[field.id].trim()) found[field.id] = `Enter the ${field.label.toLowerCase()}.`
      const changed = changes.standard[field.id]
      const problem = changed && RULES[field.id]?.(changed)
      if (problem) found[field.id] = problem
    }
    if (start.placement.departmentId && !placement.departmentId) found[K.department] = `Choose a ${labelOf(K.department).toLowerCase()}.`
    if (start.placement.designationId && !placement.designationId) found[K.designation] = `Choose a ${labelOf(K.designation).toLowerCase()}.`
    return found
  }

  /** Only what is different from the employee as it was opened. */
  function getChanges() {
    const changed = changedValues(start.editable.filter(isStandard), values, start.values).values
    const standard = Object.fromEntries(Object.entries(changed).map(([id, value]) => [columnOf(id), value]))
    if (placement.departmentId !== start.placement.departmentId) standard.department_id = placement.departmentId
    if (placement.designationId !== start.placement.designationId) standard.designation_id = placement.designationId
    const custom = start.editable.filter((field) => !isStandard(field))
    return { standard, ...changedValues(custom, values, start.values) }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const problems = validate(event.currentTarget)
    setErrors(problems)
    setFormError(null)
    if (Object.keys(problems).length) {
      setFormError({ message: 'Check the marked fields.' })
      return
    }
    if (!dirty) {
      onClose()
      return
    }
    const tooMuch = uploadProblem({ ...changes.standard, ...changes.values })
    if (tooMuch) {
      setFormError({ message: tooMuch })
      return
    }
    setSubmitting(true)
    try {
      await updateEmployee(start.profile, changes)
      onSaved()
    } catch (error) {
      const byColumn = error?.fieldErrors ?? {}
      const ids = start.groups.flatMap((group) => group.fields.map((field) => field.id))
      setErrors(Object.fromEntries(ids.filter((id) => byColumn[columnOf(id)]).map((id) => [id, byColumn[columnOf(id)]])))
      setFormError(error)
      setSubmitting(false)
    }
  }

  const stale = formError?.status === 409 || formError?.status === 404

  return (
    <Drawer
      title="Edit employee"
      description="Change the details of this employee. Empty a field to remove its value."
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={dirty}
      error={formError && <SaveError error={formError} stale={stale} what="the employee" onReload={onReload} />}
    >
      <div ref={bodyRef}>
        {start.groups.map((group) => (
          <section key={group.id} aria-label={group.title} className="mb-3">
            <h3 className="mb-3.5 text-sm font-bold text-ink">{group.title}</h3>
            {group.fields.map((field) => {
              if (FIXED.has(field.id)) return <Input key={field.id} label={field.label} value={employeeFieldValue(field, start.profile) ?? ''} disabled help="Used to sign in, so it can't be changed." />
              if (field.id === K.department)
                return (
                  <PlacementFields
                    key={field.id}
                    labels={{ department: field.label, designation: labelOf(K.designation) ?? 'Designation' }}
                    value={placement}
                    current={{ department: start.profile.department, designation: start.profile.designation }}
                    errors={{ departmentId: errors[K.department], designationId: errors[K.designation] }}
                    onChange={(next) => {
                      setPlacement(next)
                      setErrors((current) => ({ ...current, [K.department]: undefined, [K.designation]: undefined }))
                    }}
                  />
                )
              if (field.id === K.designation) return null // shown with the department
              return (
                <FieldInput
                  key={field.id}
                  field={field}
                  value={values[field.id]}
                  initialValue={start.values[field.id]}
                  onChange={(value) => change(field.id, value)}
                  error={errors[field.id]}
                  required={isRequired(field)}
                  excludeEmployeeId={field.id === K.manager ? start.profile.id : undefined}
                  {...standardProps(field)}
                />
              )
            })}
          </section>
        ))}
      </div>
    </Drawer>
  )
}
