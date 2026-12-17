/**
 * Purpose: The form control of any configured field: text, email, phone, date, time, select,
 * multi-select, files or employee picker. An inactive option is offered only where it is already chosen.
 */
import { Input } from '../../../ui/inputs/Input.jsx'
import { Select } from '../../../ui/inputs/Select.jsx'
import { Textarea } from '../../../ui/inputs/Textarea.jsx'
import { EmployeePicker } from '../../employee/components/EmployeePicker.jsx'
import { DATE_MAX, DATE_MIN, maxLengthOf } from '../utils/fieldFormValues.js'
import { FileInput } from './FileInput.jsx'

const INPUT_PROPS = {
  EMAIL: { type: 'email', inputMode: 'email', spellCheck: false },
  PHONE_NUMBER: { type: 'tel', inputMode: 'tel' },
  DATE: { type: 'date', min: DATE_MIN, max: DATE_MAX },
  DATE_TIME: { type: 'datetime-local', min: `${DATE_MIN}T00:00`, max: `${DATE_MAX}T23:59` },
  TIME: { type: 'time' },
}

const optionLabel = (option) => (option.active ? option.label : `${option.label} (inactive option)`)

function MultiSelect({ label, required, options, value, error, onChange }) {
  return (
    <fieldset className="mb-[18px]">
      <legend className="mb-1.5 text-[13px] font-semibold text-ink-body [overflow-wrap:anywhere]">
        {label}
        {required && (
          <span aria-hidden="true" className="text-error-strong">
            {' '}
            *
          </span>
        )}
      </legend>
      <div className="flex max-h-56 flex-col gap-2 overflow-auto rounded-md border border-field p-3">
        {options.map((option) => (
          <label key={option.value} className="flex items-start gap-2 text-sm text-ink-body">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              checked={value.includes(option.value)}
              onChange={(event) => onChange(event.target.checked ? [...value, option.value] : value.filter((key) => key !== option.value))}
            />
            <span className="min-w-0 [overflow-wrap:anywhere]">{optionLabel(option)}</span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[13px] text-error-strong">
          {error}
        </p>
      )}
    </fieldset>
  )
}

/**
 * @param {{ field: object, value: any, initialValue: any, onChange: (value: any) => void, error?: string, required?: boolean,
 *           singleLine?: boolean, excludeEmployeeId?: string } & Record<string, unknown>} props
 *   value, initialValue: from toFormValue(). Other props (maxLength, min, max, help…) go to a text, date or time input.
 */
export function FieldInput({ field, value, initialValue, onChange, error, required, singleLine = false, excludeEmployeeId, ...props }) {
  const shared = { label: field.label, required, error }

  if (field.type === 'EMPLOYEE') return <EmployeePicker {...shared} value={value} onChange={onChange} excludeId={excludeEmployeeId} help={props.help} />

  if (field.type === 'FILE_UPLOAD') return <FileInput field={field} value={value} initialValue={initialValue} onChange={onChange} error={error} />

  if (field.type === 'DROP_DOWN' || field.type === 'MULTI_SELECT') {
    const chosenBefore = [initialValue].flat()
    const options = field.options.filter((option) => option.active || chosenBefore.includes(option.value))
    if (field.type === 'MULTI_SELECT') return <MultiSelect {...shared} options={options} value={value} onChange={onChange} />
    const choices = options.map((option) => ({ value: option.value, label: optionLabel(option) }))
    // Free text from before the field had options: shown until something else is chosen.
    if (initialValue && !field.options.some((option) => option.value === initialValue)) choices.unshift({ value: initialValue, label: `${initialValue} (no longer an option)` })
    return (
      <Select
        {...shared}
        emptyLabel="Not provided"
        options={choices}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    )
  }

  const control = { ...shared, name: field.id, value, maxLength: maxLengthOf(field), autoComplete: 'off', onChange: (event) => onChange(event.target.value), ...INPUT_PROPS[field.type], ...props }
  if (field.type === 'TEXT' && !singleLine) return <Textarea rows={2} {...control} />
  if (field.type === 'DATE_TIME') return <Input help="In your local time." step={/:\d\d:\d\d$/.test(initialValue) ? 1 : undefined} {...control} />
  return <Input {...control} />
}
