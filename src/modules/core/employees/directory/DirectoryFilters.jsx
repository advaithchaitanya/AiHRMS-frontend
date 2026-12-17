/**
 * Purpose: The directory's filter panel: status, department, designation, manager, and the tenant's own
 * drop-down, multi-select and date fields. Every choice applies at once.
 */
import { X } from 'lucide-react'
import { EmployeePicker } from '../../../../shared/domain/employee/components/EmployeePicker.jsx'
import { STANDARD_FIELD_KEYS as K } from '../../../../shared/domain/employee/constants/standardEmployeeFields.js'
import { lookupDepartments, lookupDesignations } from '../../../../shared/domain/organization/organizationLookup.api.js'
import { DATE_MAX, DATE_MIN } from '../../../../shared/domain/fields/utils/fieldFormValues.js'
import { getTenantConfiguration } from '../../../../shared/domain/tenant-configuration/tenantConfiguration.api.js'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { CheckboxGroup } from '../../../../shared/ui/inputs/CheckboxGroup.jsx'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'
import { EMPLOYMENT_STATUSES } from '../components/employmentStatus.js'
import { FILTER_TYPES, NOT_ASSIGNED, rangeProblems, withCustom } from './filters.js'

const STATUS_OPTIONS = Object.entries(EMPLOYMENT_STATUSES).map(([value, { label }]) => ({ value, label }))
const withNotAssigned = (items) => [{ value: NOT_ASSIGNED, label: 'Not assigned' }, ...items.map((item) => ({ value: item.id, label: item.name }))]

function ManagerFilter({ label, filters, onChange }) {
  const { managers, withoutManager } = filters
  return (
    <div className="min-w-0">
      <div className="[&>*]:mb-0!">
        <EmployeePicker
          label={label}
          value={null}
          onChange={(person) => {
            if (!managers.some((item) => item.id === person.id)) onChange({ ...filters, managers: [...managers, person] })
          }}
          help="Only active employees can be chosen."
        />
      </div>
      {managers.length > 0 && (
        <ul aria-label={`Chosen: ${label}`} className="mt-2 max-h-40 space-y-1 overflow-auto">
          {managers.map((person) => (
            <li key={person.id} className="flex items-center gap-2 rounded-md border border-line bg-surface py-0.5 pr-1 pl-3 text-[13px] text-ink">
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                {formatPersonName(person)} <span className="text-xs text-ink-2">{person.code}</span>
              </span>
              <IconButton icon={X} size={16} label={`Remove ${formatPersonName(person)}`} onClick={() => onChange({ ...filters, managers: managers.filter((item) => item.id !== person.id) })} />
            </li>
          ))}
        </ul>
      )}
      <label className="mt-2.5 flex items-start gap-2 text-sm text-ink-body">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={withoutManager} onChange={(event) => onChange({ ...filters, withoutManager: event.target.checked })} />
        Not assigned
      </label>
    </div>
  )
}

function DateFilter({ label, value = {}, onChange }) {
  const problems = rangeProblems(value)
  const control = (key) => ({
    type: 'date',
    min: DATE_MIN,
    max: DATE_MAX,
    className: 'min-w-0',
    value: value[key] ?? '',
    error: problems[key],
    onChange: (event) => onChange({ ...value, [key]: event.target.value }),
  })
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="grid gap-3">
        <Input label={`${label}: from`} {...control('from')} />
        <Input label={`${label}: to`} {...control('to')} />
      </div>
    </fieldset>
  )
}

/** @param {{ id: string, tenantId: string, filters: object, onChange: (filters: object) => void }} props */
export function DirectoryFilters({ id, tenantId, filters, onChange }) {
  const query = useApiQuery(
    async (signal) => {
      const [configuration, departments, designations] = await Promise.all([getTenantConfiguration(signal), lookupDepartments(signal), lookupDesignations(signal)])
      return { fields: configuration.employeeFields, departments, designations }
    },
    ['directory-filters', tenantId],
  )

  let body
  if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} className="py-4" />
  else if (!query.data) body = <LoadingSpinner label="Loading filters…" className="py-4" />
  else {
    const { fields, departments, designations } = query.data
    const labelOf = (key, fallback) => fields.find((field) => field.id === key)?.label ?? fallback
    const list = (key, label, options, more) => <CheckboxGroup className="" label={label} options={options} value={filters[key]} onChange={(value) => onChange({ ...filters, [key]: value })} {...more} />

    body = (
      <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
        {list('statuses', 'Status', STATUS_OPTIONS)}
        {list('departmentIds', labelOf(K.department, 'Department'), withNotAssigned(departments), { help: 'Departments below a chosen one are not included.' })}
        {list('designationIds', labelOf(K.designation, 'Designation'), withNotAssigned(designations))}
        <ManagerFilter label={labelOf(K.manager, 'Manager')} filters={filters} onChange={onChange} />
        {fields
          .filter((field) => field.kind === 'custom' && FILTER_TYPES.includes(field.type))
          .map((field) => {
            const shared = { label: field.label, value: filters.custom[field.id], onChange: (value) => onChange(withCustom(filters, field.id, value)) }
            if (field.type === 'DATE') return <DateFilter key={field.id} {...shared} />
            const options = field.options.map((option) => ({ value: option.value, label: option.active ? option.label : `${option.label} (inactive option)` }))
            return <CheckboxGroup key={field.id} className="" {...shared} value={shared.value ?? []} options={options} empty="This field has no options." />
          })}
      </div>
    )
  }

  return (
    <section id={id} aria-label="Filters" className="mt-3 rounded-[10px] border border-line bg-canvas p-4">
      {body}
    </section>
  )
}
