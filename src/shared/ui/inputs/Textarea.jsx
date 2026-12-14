/**
 * Purpose: Labelled multi-line text input with help text and error message.
 */
import { forwardRef } from 'react'
import { controlClass, FormField } from './FormField.jsx'

export const Textarea = forwardRef(function Textarea({ label, required, help, error, className, rows = 4, ...props }, ref) {
  return (
    <FormField label={label} required={required} help={help} error={error} className={className}>
      {({ id, describedBy, invalid }) => (
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={`${controlClass(invalid)} min-h-[88px] resize-y`}
          {...props}
        />
      )}
    </FormField>
  )
})
