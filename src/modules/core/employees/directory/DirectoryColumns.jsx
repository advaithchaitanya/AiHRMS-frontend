/**
 * Purpose: The panel for choosing the directory's columns. Every choice applies at once.
 */
import { RotateCcw } from 'lucide-react'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { CheckboxGroup } from '../../../../shared/ui/inputs/CheckboxGroup.jsx'
import { DEFAULT_COLUMNS, isStandardField } from './useDirectoryColumns.js'

const toOptions = (fields) => fields.map((field) => ({ value: field.id, label: field.label }))

/** @param {{ id: string, columns: ReturnType<typeof import('./useDirectoryColumns.js').useDirectoryColumns> }} props */
export function DirectoryColumns({ id, columns }) {
  const { available, chosen, choose, isDefault, error, reload } = columns

  let body
  if (available) {
    const list = { value: chosen, onChange: choose, className: '' }
    body = (
      <>
        <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
          <CheckboxGroup {...list} label="Standard fields" options={toOptions([...DEFAULT_COLUMNS, ...available.filter(isStandardField)])} help="The employee's name and code are always shown." />
          <CheckboxGroup {...list} label="Custom fields" options={toOptions(available.filter((field) => !isStandardField(field)))} empty="There are no custom fields to show." help="File fields can't be shown as columns." />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-xs text-ink-2">Your choice is remembered in this browser.</p>
          {!isDefault && (
            <Button variant="link" size="sm" icon={RotateCcw} onClick={() => choose(null)}>
              Use default columns
            </Button>
          )}
        </div>
      </>
    )
  } else if (error) body = <ErrorState error={error} onRetry={reload} className="py-4" />
  else body = <LoadingSpinner label="Loading columns…" className="py-4" />

  return (
    <section id={id} aria-label="Columns" className="mt-3 rounded-[10px] border border-line bg-canvas p-4">
      {body}
    </section>
  )
}
