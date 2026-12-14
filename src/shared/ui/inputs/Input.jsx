/**
 * Purpose: Labelled text input (text, email, tel, date and similar native types) with help text,
 * error message and an optional control rendered after the input (e.g. a show-password toggle).
 */
import { forwardRef } from 'react'
import { controlClass, FormField } from './FormField.jsx'

export const Input = forwardRef(function Input({ label, required, help, error, addon, className, ...props }, ref) {
  return (
    <FormField label={label} required={required} help={help} error={error} className={className}>
      {({ id, describedBy, invalid }) => (
        <div className="flex items-center gap-2">
          <input
            ref={ref}
            id={id}
            required={required}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={controlClass(invalid)}
            {...props}
          />
          {addon}
        </div>
      )}
    </FormField>
  )
})
