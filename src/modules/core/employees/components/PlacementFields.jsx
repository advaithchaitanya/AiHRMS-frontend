/**
 * Purpose: The department and designation selects of an employee. Loads both lists, offers only
 * designations that fit the chosen department, and clears one that no longer fits, saying so.
 */
import { useState } from 'react'
import { useSession } from '../../../../auth/useSession.js'
import { isUnavailable } from '../../../../shared/api/apiError.js'
import { isDesignationCompatible, lookupDepartments, lookupDesignations } from '../../../../shared/domain/organization/organizationLookup.api.js'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { Select } from '../../../../shared/ui/inputs/Select.jsx'
import { LoadFailed } from '../../components/LoadFailed.jsx'

function lookupHelp(query, noun) {
  if (query.loading) return `Loading ${noun}s…`
  if (isUnavailable(query.error)) return `The ${noun} list isn't available yet.`
  if (query.error) return <LoadFailed what={`The ${noun}s`} onRetry={query.reload} />
  if (query.data?.length === 0) return `No ${noun}s exist yet. Add them in Setup first.`
  return undefined
}

/** The options, with the employee's current choice kept even when it is archived or the list didn't load. */
function withCurrent(options, current, query) {
  if (!current || options.some((option) => option.value === current.id)) return options
  return [{ value: current.id, label: query.data?.every((item) => item.id !== current.id) ? `${current.name} (archived)` : current.name }, ...options]
}

/**
 * @param {{ labels: { department: string, designation: string }, value: { departmentId: string, designationId: string },
 *           current?: { department: object|null, designation: object|null }, errors: { departmentId?: string, designationId?: string },
 *           onChange: (value: { departmentId: string, designationId: string }) => void }} props
 *   current: what an existing employee has; leave it out when creating, where both must be chosen.
 */
export function PlacementFields({ labels, value, current, errors, onChange }) {
  const { tenant } = useSession()
  const departments = useApiQuery((signal) => lookupDepartments(signal), ['departments-lookup', tenant?.id])
  const designations = useApiQuery((signal) => lookupDesignations(signal), ['designations-lookup', tenant?.id])
  const [note, setNote] = useState(null)
  const { departmentId, designationId } = value
  const noun = { department: labels.department.toLowerCase(), designation: labels.designation.toLowerCase() }

  const departmentOptions = withCurrent((departments.data ?? []).map((item) => ({ value: item.id, label: item.name })), current?.department, departments)
  const fitting = (designations.data ?? []).filter((item) => !departmentId || isDesignationCompatible(item, departmentId))
  const designationOptions = withCurrent(
    fitting.map((item) => ({ value: item.id, label: item.departmentId ? item.name : `${item.name} (any ${noun.department})` })),
    designationId === current?.designation?.id ? current?.designation : null,
    designations,
  )

  function changeDepartment(id) {
    const chosen = designations.data?.find((item) => item.id === designationId)
    const clears = Boolean(chosen) && !isDesignationCompatible(chosen, id)
    setNote(clears ? `${chosen.name} was cleared because it belongs to a different ${noun.department}.` : null)
    onChange({ departmentId: id, designationId: clears ? '' : designationId })
  }

  function changeDesignation(id) {
    setNote(null)
    onChange({ departmentId, designationId: id })
  }

  // An employee who already has one can only move to another one.
  const emptyLabel = (key, selected) => {
    if (current && !current[key]) return 'Not assigned'
    return current && selected ? undefined : `Choose a ${noun[key]}`
  }
  const disabled = Boolean(departments.error || designations.error)

  return (
    <>
      <Select
        label={labels.department}
        required={!current || Boolean(current.department)}
        emptyLabel={emptyLabel('department', departmentId)}
        options={departmentOptions}
        disabled={disabled}
        help={lookupHelp(departments, noun.department)}
        value={departmentId}
        error={errors.departmentId}
        onChange={(event) => changeDepartment(event.target.value)}
      />
      <Select
        label={labels.designation}
        required={!current || Boolean(current.designation)}
        emptyLabel={emptyLabel('designation', designationId)}
        options={designationOptions}
        disabled={disabled}
        help={note ?? lookupHelp(designations, noun.designation) ?? (departmentId ? `Showing ${noun.designation}s that fit this ${noun.department}.` : undefined)}
        value={designationId}
        error={errors.designationId}
        onChange={(event) => changeDesignation(event.target.value)}
      />
    </>
  )
}
