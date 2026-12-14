/**
 * Purpose: Labelled native single-select. Options are { value, label } pairs supplied by the caller
 * from real data; an optional empty choice represents "none".
 */
import { forwardRef } from 'react'
import { controlClass, FormField } from './FormField.jsx'

export const Select = forwardRef(function Select({ label, required, help, error, options, emptyLabel, className, ...props }, ref) {
  return (
    <FormField label={label} required={required} help={help} error={error} className={className}>
      {({ id, describedBy, invalid }) => (
        <select
          ref={ref}
          id={id}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={controlClass(invalid)}
          {...props}
        >
          {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  )
})
