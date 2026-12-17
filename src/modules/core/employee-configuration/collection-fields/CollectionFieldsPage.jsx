/**
 * Purpose: Collection fields tab (V4.1): the tenant's collection categories and the fields of the
 * selected category (CustomFieldsSection). Categories can be added, renamed, archived and restored
 * (?view=archived). No category is assumed to exist.
 */
import { Archive, FolderPlus, Folders, ListPlus, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { ViewSwitch } from '../../../../shared/ui/navigation/ViewSwitch.jsx'
import { cx } from '../../../../shared/utils/cx.js'
import { SetupTaskFooter } from '../../setup/components/SetupTaskFooter.jsx'
import { ArchivedCategoriesTable, CategoryArchiveDialog, CategoryRestoreDialog } from '../components/CategoryArchive.jsx'
import { CategoryDrawer } from '../components/CategoryDrawer.jsx'
import { CustomFieldsSection } from '../components/CustomFieldsSection.jsx'
import { useConfigurationQuery } from '../EmployeeConfigurationPage.jsx'
import { FIELD_EDITING_AVAILABLE } from '../fieldConfiguration.api.js'

const EDITING_REASON = "Category and field editing isn't available yet: the backend has no collection-configuration endpoints."

const VIEWS = [
  { value: 'active', label: 'Categories', icon: Folders },
  { value: 'archived', label: 'Archived categories', icon: Archive },
]

function Categories({ categories, selectedId, onSelect, onAddCategory, onRename, onArchive, onChanged }) {
  const selected = categories.find((category) => category.id === selectedId) ?? categories[0]

  if (categories.length === 0) {
    return (
      <EmptyState
        icon={FolderPlus}
        title="No collection categories yet"
        description="Collection categories hold repeating information, such as records added over time."
        action={
          FIELD_EDITING_AVAILABLE && (
            <Button variant="primary" icon={Plus} onClick={onAddCategory}>
              Add category
            </Button>
          )
        }
      />
    )
  }

  return (
    <div className="grid items-start gap-[22px] md:grid-cols-[minmax(160px,215px)_minmax(0,1fr)]">
      <nav aria-label="Collection categories" className="rounded-[7px] border border-line bg-canvas p-[13px]">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-bold text-ink">Categories</p>
          {FIELD_EDITING_AVAILABLE && <IconButton icon={Plus} size={16} label="Add category" onClick={onAddCategory} />}
        </div>
        <ul className="mt-1 flex flex-wrap gap-1.5 md:block">
          {categories.map((category) => (
            <li key={category.id} className="min-w-[100px] flex-1 md:min-w-0">
              <button
                type="button"
                onClick={() => onSelect(category.id)}
                aria-current={category.id === selected.id ? 'true' : undefined}
                className={cx(
                  'my-0 block w-full rounded-[5px] p-3 text-left transition-colors duration-150 md:my-2',
                  category.id === selected.id ? 'bg-primary-soft text-primary-hover' : 'bg-surface text-ink-body hover:bg-hover',
                )}
              >
                <strong className="block [overflow-wrap:anywhere]">{category.label}</strong>
                <small className="mt-0.5 block text-[11px] text-ink-2">
                  {category.fields.length} {category.fields.length === 1 ? 'field' : 'fields'}
                </small>
              </button>
            </li>
          ))}
        </ul>
        {FIELD_EDITING_AVAILABLE && (
          <Button size="sm" icon={Plus} className="mt-1.5 w-full text-primary" onClick={onAddCategory}>
            Add category
          </Button>
        )}
      </nav>
      <section aria-label={selected.label} className="min-w-0">
        <CustomFieldsSection
          key={selected.id}
          category={selected}
          heading={
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h2 className="text-lg font-bold tracking-tight text-ink [overflow-wrap:anywhere]">{selected.label}</h2>
                {FIELD_EDITING_AVAILABLE && (
                  <>
                    <IconButton icon={Pencil} size={16} label={`Rename ${selected.label}`} onClick={() => onRename(selected)} />
                    <IconButton icon={Archive} size={16} label={`Archive category ${selected.label}`} onClick={() => onArchive(selected)} />
                  </>
                )}
              </div>
              <p className="text-[13px] text-ink-2 [overflow-wrap:anywhere]">Configure the fields included in {selected.label.toLowerCase()} records.</p>
            </div>
          }
          addLabel="Add field"
          fields={selected.fields}
          takenLabels={selected.fields.map((field) => field.label.toLowerCase())}
          capacity={selected.capacity}
          unavailableReason={EDITING_REASON}
          empty={<EmptyState icon={ListPlus} title="No fields in this category" description="Add the first field to start collecting this information." />}
          onChanged={onChanged}
        />
      </section>
    </div>
  )
}

export function CollectionFieldsPage() {
  const query = useConfigurationQuery()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view = FIELD_EDITING_AVAILABLE && params.get('view') === 'archived' ? 'archived' : 'active'
  const [selectedId, setSelectedId] = useState(null)
  const [version, setVersion] = useState(0)
  // null: closed; { type: 'form' | 'archive' | 'restore', category: object | null (adding) }
  const [dialog, setDialog] = useState(null)
  const open = (type, category = null) => setDialog({ type, category })
  const close = () => setDialog(null)

  /** Closes the dialog and loads both lists again. */
  function finish(message) {
    close()
    setVersion((current) => current + 1)
    query.reload()
    if (message) toast.show(message)
  }

  function handleSaved(category, renamed) {
    if (category.id) setSelectedId(category.id)
    if (!renamed) setParams({}, { replace: true })
    finish(`${category.label} ${renamed ? 'renamed' : 'created'}.`)
  }

  let body
  if (view === 'archived') body = <ArchivedCategoriesTable version={version} onRestore={(category) => open('restore', category)} />
  else if (query.loading && !query.data) body = <LoadingSpinner label="Loading collection fields…" />
  else if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else
    body = (
      <Categories
        categories={query.data.collectionCategories}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAddCategory={() => open('form')}
        onRename={(category) => open('form', category)}
        onArchive={(category) => open('archive', category)}
        onChanged={query.reload}
      />
    )

  const others = (query.data?.collectionCategories ?? []).filter((category) => category.id !== dialog?.category?.id)
  const shared = { category: dialog?.category, onClose: close, onReload: () => finish() }
  return (
    <>
      {FIELD_EDITING_AVAILABLE && (
        <div className="mb-4">
          <ViewSwitch label="Show categories" views={VIEWS} value={view} onChange={(next) => setParams(next === 'archived' ? { view: next } : {}, { replace: true })} />
        </div>
      )}
      {body}
      <SetupTaskFooter taskKey="collection_fields" note={FIELD_EDITING_AVAILABLE ? undefined : EDITING_REASON} />

      {dialog?.type === 'form' && <CategoryDrawer {...shared} takenLabels={others.map((category) => category.label.toLowerCase())} onSaved={handleSaved} />}
      {dialog?.type === 'archive' && <CategoryArchiveDialog {...shared} onArchived={() => finish(`${dialog.category.label} archived.`)} />}
      {dialog?.type === 'restore' && <CategoryRestoreDialog {...shared} onRestored={() => finish(`${dialog.category.label} restored.`)} />}
    </>
  )
}
