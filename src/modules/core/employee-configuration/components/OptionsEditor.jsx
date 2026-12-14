/**
 * Purpose: Edits the options of a single- or multi-select field. Existing options keep their stored
 * key: they can be renamed or deactivated, never deleted. New options can be added and removed
 * freely before saving.
 */
import { Plus, RotateCcw, X } from 'lucide-react'
import { useId } from 'react'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { controlClass } from '../../../../shared/ui/inputs/FormField.jsx'
import { cx } from '../../../../shared/utils/cx.js'
import { FIELD_LIMITS } from '../fieldConfiguration.api.js'

let nextRowId = 0
/** A new, unsaved option row. `existing` rows come from the configuration and carry a key. */
export const newOptionRow = (label = '') => ({ rowId: `new-${(nextRowId += 1)}`, key: null, label, isActive: true, existing: false })
export const existingOptionRows = (options) =>
  options.map((option) => ({ rowId: `key-${option.value}`, key: option.value, label: option.label, isActive: option.active, existing: true }))

/** @param {{ rows: object[], onChange: (rows: object[]) => void, error?: string }} props */
export function OptionsEditor({ rows, onChange, error }) {
  const headingId = useId()
  const errorId = useId()
  const update = (rowId, patch) => onChange(rows.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)))

  return (
    <fieldset className="mb-[18px]" aria-describedby={error ? errorId : undefined}>
      <legend id={headingId} className="mb-1.5 text-[13px] font-semibold text-ink-body">
        Options{' '}
        <span aria-hidden="true" className="text-error-strong">
          *
        </span>
      </legend>
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <li key={row.rowId} className="flex items-center gap-2">
            <input
              aria-label={`Option ${index + 1}`}
              value={row.label}
              maxLength={FIELD_LIMITS.optionLabel}
              disabled={!row.isActive}
              placeholder={`Option ${index + 1}`}
              onChange={(event) => update(row.rowId, { label: event.target.value })}
              className={cx(controlClass(false), !row.isActive && 'line-through')}
            />
            {row.existing ? (
              row.isActive ? (
                <IconButton icon={X} size={16} label={`Deactivate ${row.label || `option ${index + 1}`}`} onClick={() => update(row.rowId, { isActive: false })} />
              ) : (
                <IconButton icon={RotateCcw} size={16} label={`Reactivate ${row.label || `option ${index + 1}`}`} onClick={() => update(row.rowId, { isActive: true })} />
              )
            ) : (
              <IconButton icon={X} size={16} label={`Remove option ${index + 1}`} onClick={() => onChange(rows.filter((item) => item.rowId !== row.rowId))} />
            )}
          </li>
        ))}
      </ol>
      <Button variant="link" size="sm" icon={Plus} className="mt-2" disabled={rows.length >= FIELD_LIMITS.options} onClick={() => onChange([...rows, newOptionRow()])}>
        Add option
      </Button>
      <p className="mt-1 text-xs text-ink-2">
        Saved options can be renamed or deactivated but not deleted, so existing answers keep their meaning. Up to {FIELD_LIMITS.options} options.
      </p>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-error-strong">
          {error}
        </p>
      )}
    </fieldset>
  )
}
