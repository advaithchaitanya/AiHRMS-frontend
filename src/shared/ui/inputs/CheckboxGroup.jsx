/**
 * Purpose: Labelled list of checkboxes for choosing any number of options. Long lists scroll.
 */

/**
 * @param {{ label: string, required?: boolean, help?: string, error?: string, options: { value: string, label: string }[],
 *           value: string[], onChange: (value: string[]) => void, empty?: string, className?: string }} props
 *   empty: shown when there are no options
 */
export function CheckboxGroup({ label, required, help, error, options, value, onChange, empty, className = 'mb-[18px]' }) {
  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className="mb-1.5 text-[13px] font-semibold text-ink-body [overflow-wrap:anywhere]">
        {label}
        {required && (
          <span aria-hidden="true" className="text-error-strong">
            {' '}
            *
          </span>
        )}
      </legend>
      <div className="flex max-h-56 flex-col gap-2 overflow-auto rounded-md border border-field bg-surface p-3">
        {options.length === 0 && empty && <p className="text-[13px] text-ink-2">{empty}</p>}
        {options.map((option) => (
          <label key={option.value} className="flex items-start gap-2 text-sm text-ink-body">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              checked={value.includes(option.value)}
              onChange={(event) => onChange(event.target.checked ? [...value, option.value] : value.filter((key) => key !== option.value))}
            />
            <span className="min-w-0 [overflow-wrap:anywhere]">{option.label}</span>
          </label>
        ))}
      </div>
      {help && <p className="mt-1.5 text-xs text-ink-2">{help}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-[13px] text-error-strong">
          {error}
        </p>
      )}
    </fieldset>
  )
}
