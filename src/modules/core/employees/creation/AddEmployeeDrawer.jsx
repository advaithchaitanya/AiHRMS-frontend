/**
 * Purpose: Add employee drawer: loads tenant-configured labels and the real department and
 * designation lists, filters designations to those compatible with the chosen department, validates,
 * submits once, keeps the draft and shows server field errors (e.g. a taken employee code) on
 * failure, and reports the created employee only after the server confirms it.
 */
import { useState } from 'react'
import { useSession } from '../../../../auth/useSession.js'
import { isUnavailable } from '../../../../shared/api/apiError.js'
import { STANDARD_FIELD_KEYS as K, standardFieldLabel } from '../../../../shared/domain/employee/constants/standardEmployeeFields.js'
import { isDesignationCompatible, lookupDepartments, lookupDesignations } from '../../../../shared/domain/organization/organizationLookup.api.js'
import { getTenantConfiguration } from '../../../../shared/domain/tenant-configuration/tenantConfiguration.api.js'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { EmployeeCreationForm } from './EmployeeCreationForm.jsx'
import { useCreateEmployee } from './useCreateEmployee.js'
import { validateEmployeeCreation } from './validateEmployeeCreation.js'

const EMPTY = { firstName: '', middleName: '', lastName: '', code: '', email: '', departmentId: '', designationId: '', password: '' }

function lookupHelp(query, noun) {
  if (query.loading) return `Loading ${noun}s…`
  if (isUnavailable(query.error)) return `The ${noun} list isn't available yet.`
  if (query.error) return `The ${noun} list couldn't be loaded.`
  if (query.data?.length === 0) return `No ${noun}s exist yet. Add them in Setup first.`
  return undefined
}

/** @param {{ onClose: () => void, onCreated: (employee: object) => void }} props */
export function AddEmployeeDrawer({ onClose, onCreated }) {
  const { tenant } = useSession()
  const configuration = useApiQuery((signal) => getTenantConfiguration(signal), ['configuration', tenant?.id])
  const departments = useApiQuery((signal) => lookupDepartments(signal), ['departments-lookup', tenant?.id])
  const designations = useApiQuery((signal) => lookupDesignations(signal), ['designations-lookup', tenant?.id])
  const { create, submitting } = useCreateEmployee()

  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [designationNote, setDesignationNote] = useState(null)

  const fields = configuration.data?.employeeFields
  const labels = {
    firstName: standardFieldLabel(fields, K.firstName),
    middleName: standardFieldLabel(fields, K.middleName),
    lastName: standardFieldLabel(fields, K.lastName),
    code: standardFieldLabel(fields, K.employeeCode),
    email: standardFieldLabel(fields, K.officeEmail),
    department: standardFieldLabel(fields, K.department),
    designation: standardFieldLabel(fields, K.designation),
  }

  const designationList = designations.data ?? []
  const departmentOptions = (departments.data ?? []).map((item) => ({ value: item.id, label: item.name }))
  const designationOptions = designationList
    .filter((item) => !values.departmentId || isDesignationCompatible(item, values.departmentId))
    .map((item) => ({ value: item.id, label: item.departmentId ? item.name : `${item.name} (any ${labels.department.toLowerCase()})` }))

  function handleChange(field, value) {
    const next = { ...values, [field]: value }
    if (field === 'departmentId') {
      // A designation tied to another department no longer fits: clear it and say why.
      const chosen = designationList.find((item) => item.id === values.designationId)
      if (chosen && !isDesignationCompatible(chosen, value)) {
        next.designationId = ''
        setDesignationNote(`${chosen.name} was cleared because it belongs to a different ${labels.department.toLowerCase()}.`)
      } else setDesignationNote(null)
    }
    if (field === 'designationId') setDesignationNote(null)
    setValues(next)
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validateEmployeeCreation(values, { labels, designations: designationList })
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) return

    try {
      const employee = await create(values)
      if (employee) onCreated(employee)
    } catch (error) {
      setErrors(error.formFieldErrors ?? {})
      setFormError(error?.message || "The employee couldn't be added. Try again.")
    }
  }

  const lookupsDisabled = Boolean(departments.error || designations.error)

  return (
    <Drawer
      title="Add employee"
      description="Enter the basics now. Other profile information can be filled in later."
      submitLabel="Add employee"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={Object.values(values).some((value) => value !== '')}
      error={formError}
    >
      <EmployeeCreationForm
        values={values}
        errors={errors}
        labels={labels}
        departmentOptions={departmentOptions}
        designationOptions={designationOptions}
        departmentHelp={lookupHelp(departments, labels.department.toLowerCase())}
        designationHelp={designationNote ?? lookupHelp(designations, labels.designation.toLowerCase()) ?? (values.departmentId ? `Showing ${labels.designation.toLowerCase()}s that fit this ${labels.department.toLowerCase()}.` : undefined)}
        lookupsDisabled={lookupsDisabled}
        onChange={handleChange}
      />
    </Drawer>
  )
}
