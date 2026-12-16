/**
 * Purpose: The custom fields of one scope (employee profiles, or one collection category): the active
 * and archived lists (?fields=archived) and every action on them: add, edit, archive, restore and clear.
 */
import { Archive, ArchiveRestore, Eraser, ListChecks, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { ViewSwitch } from '../../../../shared/ui/navigation/ViewSwitch.jsx'
import { FIELD_EDITING_AVAILABLE, listArchivedFields } from '../fieldConfiguration.api.js'
import { ClearFieldDrawer } from './ClearFieldDrawer.jsx'
import { FieldArchiveDialog, FieldRestoreDialog } from './FieldArchive.jsx'
import { FieldCapacityIndicator } from './FieldCapacityIndicator.jsx'
import { FieldEditorDrawer } from './FieldEditorDrawer.jsx'
import { FieldsTable } from './FieldsTable.jsx'

const VIEWS = [
  { value: 'active', label: 'Active fields', icon: ListChecks },
  { value: 'archived', label: 'Archived fields', icon: Archive },
]

function ArchivedFields({ categoryId, caption, version, onRestore, onClear }) {
  const query = useApiQuery((signal) => listArchivedFields(categoryId, signal), ['archived-fields', categoryId, version])
  if (query.loading && !query.data) return <LoadingSpinner label="Loading archived fields…" />
  if (query.error) return <ErrorState error={query.error} onRetry={query.reload} />
  return (
    <FieldsTable
      caption={caption}
      fields={query.data}
      showArchived
      busy={query.loading}
      renderActions={(field) => (
        <span className="inline-flex gap-2">
          <Button size="sm" icon={ArchiveRestore} aria-label={`Restore ${field.label}`} onClick={() => onRestore(field)}>
            Restore
          </Button>
          <Button size="sm" icon={Eraser} aria-label={`Clear ${field.label}`} onClick={() => onClear(field)}>
            Clear
          </Button>
        </span>
      )}
      empty={<EmptyState icon={Archive} title="No archived fields" description="Fields you archive appear here. They can be restored, or cleared to free their slot." />}
    />
  )
}

/**
 * @param {{ category?: { id: string, label: string }|null, heading: import('react').ReactNode, addLabel: string, fields: object[],
 *           takenLabels: string[], capacity: object[], empty: import('react').ReactNode, unavailableReason: string, onChanged: () => void }} props
 *   category: null for employee fields. takenLabels: lowercase labels in use in this scope. onChanged: load the configuration again.
 */
export function CustomFieldsSection({ category = null, heading, addLabel, fields, takenLabels, capacity, empty, unavailableReason, onChanged }) {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view = params.get('fields') === 'archived' ? 'archived' : 'active'
  const [version, setVersion] = useState(0)
  // null: closed; { type: 'edit' | 'archive' | 'restore' | 'clear', field: object | null (adding) }
  const [dialog, setDialog] = useState(null)
  const open = (type, field = null) => setDialog({ type, field })
  const close = () => setDialog(null)
  const categoryId = category?.id ?? null

  /** Closes the dialog and loads both lists again. */
  function finish(message) {
    close()
    setVersion((current) => current + 1)
    onChanged()
    if (message) toast.show(message)
  }

  function changeView(next) {
    setParams(
      (current) => {
        if (next === 'archived') current.set('fields', next)
        else current.delete('fields')
        return current
      },
      { replace: true },
    )
  }

  const shared = { categoryId, field: dialog?.field, onClose: close, onReload: () => finish() }
  return (
    <>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        {heading}
        <Button variant="primary" icon={Plus} disabled={!FIELD_EDITING_AVAILABLE} title={FIELD_EDITING_AVAILABLE ? undefined : unavailableReason} onClick={() => open('edit')}>
          {addLabel}
        </Button>
      </div>
      {FIELD_EDITING_AVAILABLE && (
        <div className="mb-3">
          <ViewSwitch label="Show fields" views={VIEWS} value={view} onChange={changeView} />
        </div>
      )}

      {view === 'active' ? (
        <FieldsTable
          caption={category ? `${category.label} fields` : 'Custom employee fields'}
          fields={fields}
          renderActions={
            FIELD_EDITING_AVAILABLE
              ? (field) => (
                  <>
                    <IconButton icon={Pencil} size={16} label={`Edit ${field.label}`} onClick={() => open('edit', field)} />
                    <IconButton icon={Archive} size={16} label={`Archive ${field.label}`} onClick={() => open('archive', field)} />
                  </>
                )
              : undefined
          }
          empty={empty}
        />
      ) : (
        <ArchivedFields
          key={categoryId}
          categoryId={categoryId}
          caption={category ? `Archived ${category.label} fields` : 'Archived employee fields'}
          version={version}
          onRestore={(field) => open('restore', field)}
          onClear={(field) => open('clear', field)}
        />
      )}
      <FieldCapacityIndicator capacity={capacity} />

      {dialog?.type === 'edit' && (
        <FieldEditorDrawer
          {...shared}
          categoryLabel={category?.label}
          capacity={capacity}
          takenLabels={takenLabels.filter((label) => label !== dialog.field?.label.toLowerCase())}
          onSaved={(label, editing) => finish(`${label} ${editing ? 'updated' : 'added'}.`)}
        />
      )}
      {dialog?.type === 'archive' && <FieldArchiveDialog {...shared} onArchived={() => finish(`${dialog.field.label} archived.`)} />}
      {dialog?.type === 'restore' && <FieldRestoreDialog {...shared} onRestored={() => finish(`${dialog.field.label} restored.`)} />}
      {dialog?.type === 'clear' && (
        <ClearFieldDrawer
          {...shared}
          onCleared={(count) => finish(`${dialog.field.label} cleared. ${count === 1 ? '1 value was' : `${count} values were`} removed.`)}
        />
      )}
    </>
  )
}
