/**
 * Purpose: Label, help text and error message wrapper shared by every form control. Passes the ids
 * a control needs (aria-describedby, aria-invalid) through a render prop.
 */
import { useId } from 'react'

export const controlClass = (invalid) =>
  [
    'block min-h-10 w-full rounded-md border bg-surface px-[11px] py-[9px] text-sm text-ink transition-colors duration-150',
    'placeholder:text-ink-3 disabled:bg-surface-2 disabled:text-ink-2',
    invalid ? 'border-error' : 'border-field hover:border-line-strong',
  ].join(' ')

/**
 * @param {{ label: string, required?: boolean, help?: string, error?: string,
 *           children: (ids: { id: string, describedBy?: string, invalid: boolean }) => import('react').ReactNode }} props
 */
export function FormField({ label, required = false, help, error, children, className }) {
  const id = useId()
  const helpId = help ? `${id}-help` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className ?? 'mb-[18px]'}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink-body">
        {label}
        {required && (
          <span aria-hidden="true" className="text-error-strong">
            {' '}
            *
          </span>
        )}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {help && (
        <p id={helpId} className="mt-1.5 text-xs text-ink-2">
          {help}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-[13px] text-error-strong">
          {error}
        </p>
      )}
    </div>
  )
}
