/**
 * Purpose: Edit employee drawer: every configured field except files, grouped as on the profile. Sends
 * only what changed. If the employee or a field changed meanwhile nothing is saved, and the draft stays
 * until the administrator chooses to reload. The code and work email are sign-in names and stay fixed.
 */
import { useEffect, useRef, useState } from 'react'
import { FieldInput } from '../../../../shared/domain/fields/components/FieldInput.jsx'
import { fieldProblem, incompleteFieldIds, isEditableField, isSameValue, toFormValue, toRequestValue } from '../../../../shared/domain/fields/utils/fieldFormValues.js'
import { STANDARD_FIELD_KEYS as K } from '../../../../shared/domain/employee/constants/standardEmployeeFields.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { SaveError } from '../../components/SaveError.jsx'
import { PlacementFields } from '../components/PlacementFields.jsx'
import { EMPLOYEE_LIMITS, updateEmployee } from '../employees.api.js'
import { employeeFieldValue } from '../utils/resolveProfileSections.js'

const FIXED = new Set([K.employeeCode, K.officeEmail])
const REQUIRED = new Set([K.firstName, K.lastName])
// The API names these by column, the configuration by meaning.
const COLUMNS = { [K.department]: 'department_id', [K.designation]: 'designation_id', [K.manager]: 'manager_id' }
const columnOf = (id) => COLUMNS[id] ?? id

const isPlacement = (field) => field.id === K.department || field.id === K.designation
const isStandard = (field) => field.defaultLabel !== null

/** What the control of a standard field needs beyond its type. */
function standardProps(field) {
  if (!isStandard(field)) return {}
  if (field.id === K.dateOfBirth) return { min: '1900-01-01', max: new Date().toLocaleDateString('sv') } // sv: YYYY-MM-DD
  if (field.id === K.manager) return { help: 'Only active employees can be chosen.' }
  if (field.type !== 'TEXT') return {}
  return { singleLine: true, maxLength: [K.gender, K.maritalStatus].includes(field.id) ? EMPLOYEE_LIMITS.shortText : EMPLOYEE_LIMITS.name }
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
    return { profile, groups, editable, values, placement, hasFiles: sections.some((section) => section.type === 'fields' && section.fields.some((field) => field.type === 'FILE_UPLOAD')) }
  })
  const [values, setValues] = useState(start.values)
  const [placement, setPlacement] = useState(start.placement)
  const [errors, setErrors] = useState({}) // by field id
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const bodyRef = useRef(null)

  // The form is long: bring the first marked field into view.
  useEffect(() => {
    const invalid = formError && bodyRef.current?.querySelector('[aria-invalid="true"]')
    invalid?.scrollIntoView({ block: 'center' })
    invalid?.focus()
  }, [formError])

  const changedFields = start.editable.filter((field) => !isSameValue(field, values[field.id], start.values[field.id]))
  const placementChanged = placement.departmentId !== start.placement.departmentId || placement.designationId !== start.placement.designationId
  const labelOf = (id) => start.groups.flatMap((group) => group.fields).find((field) => field.id === id)?.label

  function change(id, value) {
    setValues((current) => ({ ...current, [id]: value }))
    setErrors((current) => ({ ...current, [id]: undefined }))
  }

  function validate(form) {
    const found = {}
    for (const field of start.editable) {
      if (REQUIRED.has(field.id) && !values[field.id].trim()) found[field.id] = `Enter the ${field.label.toLowerCase()}.`
      else found[field.id] = fieldProblem(field, values[field.id])
    }
    for (const id of incompleteFieldIds(form)) found[id] = 'Fill in the whole value, or clear it.'
    if (start.placement.departmentId && !placement.departmentId) found[K.department] = `Choose a ${labelOf(K.department).toLowerCase()}.`
    if (start.placement.designationId && !placement.designationId) found[K.designation] = `Choose a ${labelOf(K.designation).toLowerCase()}.`
    return Object.fromEntries(Object.entries(found).filter(([, message]) => message))
  }

  function changes() {
    const result = { standard: {}, values: {}, versions: {} }
    for (const field of changedFields) {
      const value = toRequestValue(field, values[field.id])
      if (isStandard(field)) result.standard[columnOf(field.id)] = value
      else {
        result.values[field.id] = value
        result.versions[field.id] = field.version
      }
    }
    if (placement.departmentId !== start.placement.departmentId) result.standard.department_id = placement.departmentId
    if (placement.designationId !== start.placement.designationId) result.standard.designation_id = placement.designationId
    return result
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
    if (changedFields.length === 0 && !placementChanged) {
      onClose()
      return
    }
    setSubmitting(true)
    try {
      await updateEmployee(start.profile, changes())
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
      dirty={changedFields.length > 0 || placementChanged}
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
                  required={REQUIRED.has(field.id)}
                  excludeEmployeeId={field.id === K.manager ? start.profile.id : undefined}
                  {...standardProps(field)}
                />
              )
            })}
          </section>
        ))}
      </div>
      {start.hasFiles && <p className="text-xs text-ink-2">The photo and files can&apos;t be changed here yet.</p>}
    </Drawer>
  )
}
