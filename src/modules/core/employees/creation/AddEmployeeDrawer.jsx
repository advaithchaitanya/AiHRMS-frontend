/**
 * Purpose: Add employee drawer: loads tenant-configured labels, validates, submits once, keeps the draft
 * and shows server field errors (e.g. a taken employee code) on failure, and reports the created
 * employee only after the server confirms it.
 */
import { useState } from 'react'
import { useSession } from '../../../../auth/useSession.js'
import { STANDARD_FIELD_KEYS as K, standardFieldLabel } from '../../../../shared/domain/employee/constants/standardEmployeeFields.js'
import { getTenantConfiguration } from '../../../../shared/domain/tenant-configuration/tenantConfiguration.api.js'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { useFocusInvalid } from '../../../../shared/hooks/useFocusInvalid.js'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { EmployeeCreationForm } from './EmployeeCreationForm.jsx'
import { useCreateEmployee } from './useCreateEmployee.js'
import { validateEmployeeCreation } from './validateEmployeeCreation.js'

const EMPTY = { firstName: '', middleName: '', lastName: '', code: '', email: '', departmentId: '', designationId: '', password: '' }

/** @param {{ onClose: () => void, onCreated: (employee: object) => void }} props */
export function AddEmployeeDrawer({ onClose, onCreated }) {
  const { tenant } = useSession()
  const configuration = useApiQuery((signal) => getTenantConfiguration(signal), ['configuration', tenant?.id])
  const { create, submitting } = useCreateEmployee()

  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const bodyRef = useFocusInvalid(formError)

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

  function handleChange(changes) {
    setValues((current) => ({ ...current, ...changes }))
    setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(changes).map((field) => [field, undefined])) }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validateEmployeeCreation(values, { labels })
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length) {
      setFormError({ message: 'Check the marked fields.' })
      return
    }

    try {
      const employee = await create(values)
      if (employee) onCreated(employee)
    } catch (error) {
      const fieldErrors = error.formFieldErrors ?? {}
      setErrors(fieldErrors)
      // A 400 only says that something is invalid; the fields say what.
      const marked = error.status === 400 && Object.keys(fieldErrors).some((field) => field in EMPTY)
      setFormError({ message: marked ? 'Check the marked fields.' : error.message || "The employee couldn't be added. Try again." })
    }
  }

  return (
    <Drawer
      title="Add employee"
      description="Enter the basics now. Other profile information can be filled in later."
      submitLabel="Add employee"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={Object.values(values).some((value) => value !== '')}
      error={formError?.message}
    >
      <div ref={bodyRef}>
        <EmployeeCreationForm values={values} errors={errors} labels={labels} onChange={handleChange} />
      </div>
    </Drawer>
  )
}
