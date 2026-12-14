/**
 * Purpose: Collection fields tab (V4.1): the tenant's collection categories and the fields of the
 * selected category, with capacity. Categories can be added, and fields added and edited, in
 * drawers. No category is assumed to exist.
 */
import { FolderPlus, ListPlus, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { cx } from '../../../../shared/utils/cx.js'
import { SetupTaskFooter } from '../../setup/components/SetupTaskFooter.jsx'
import { CategoryDrawer } from '../components/CategoryDrawer.jsx'
import { FieldCapacityIndicator } from '../components/FieldCapacityIndicator.jsx'
import { FieldEditorDrawer } from '../components/FieldEditorDrawer.jsx'
import { FieldsTable } from '../components/FieldsTable.jsx'
import { useConfigurationQuery } from '../EmployeeConfigurationPage.jsx'
import { FIELD_EDITING_AVAILABLE } from '../fieldConfiguration.api.js'

const EDITING_REASON = "Category and field editing isn't available yet: the backend has no collection-configuration endpoints."

function Categories({ categories, selectedId, onSelect, onAddCategory, onAddField, onEditField }) {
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-ink [overflow-wrap:anywhere]">{selected.label}</h2>
            <p className="text-[13px] text-ink-2 [overflow-wrap:anywhere]">Configure the fields included in {selected.label.toLowerCase()} records.</p>
          </div>
          {FIELD_EDITING_AVAILABLE && (
            <Button variant="primary" icon={Plus} onClick={() => onAddField(selected)}>
              Add field
            </Button>
          )}
        </div>
        <div className="mt-4">
          <FieldsTable
            caption={`${selected.label} fields`}
            fields={selected.fields}
            onEdit={FIELD_EDITING_AVAILABLE ? (field) => onEditField(selected, field) : undefined}
            empty={<EmptyState icon={ListPlus} title="No fields in this category" description="Add the first field to start collecting this information." />}
          />
        </div>
        <FieldCapacityIndicator capacity={selected.capacity} />
      </section>
    </div>
  )
}

export function CollectionFieldsPage() {
  const query = useConfigurationQuery()
  const toast = useToast()
  const [selectedId, setSelectedId] = useState(null)
  const [addingCategory, setAddingCategory] = useState(false)
  // { category, field } while the field drawer is open; field null = adding
  const [fieldEditor, setFieldEditor] = useState(null)

  function handleCategorySaved(category) {
    setAddingCategory(false)
    if (category.id) setSelectedId(category.id)
    toast.show(`${category.label} created.`)
    query.reload()
  }

  function handleFieldSaved(label, wasEditing) {
    setFieldEditor(null)
    toast.show(wasEditing ? `${label} updated.` : `${label} added.`)
    query.reload()
  }

  let body
  if (query.loading && !query.data) body = <LoadingSpinner label="Loading collection fields…" />
  else if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else
    body = (
      <Categories
        categories={query.data.collectionCategories}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAddCategory={() => setAddingCategory(true)}
        onAddField={(category) => setFieldEditor({ category, field: null })}
        onEditField={(category, field) => setFieldEditor({ category, field })}
      />
    )

  const categories = query.data?.collectionCategories ?? []

  return (
    <>
      {body}
      <SetupTaskFooter taskKey="collection_fields" note={FIELD_EDITING_AVAILABLE ? undefined : EDITING_REASON} />

      {addingCategory && (
        <CategoryDrawer takenLabels={categories.map((category) => category.label.toLowerCase())} onClose={() => setAddingCategory(false)} onSaved={handleCategorySaved} />
      )}
      {fieldEditor && (
        <FieldEditorDrawer
          scope="collection"
          field={fieldEditor.field}
          categoryId={fieldEditor.category.id}
          categoryLabel={fieldEditor.category.label}
          capacity={fieldEditor.category.capacity}
          takenLabels={fieldEditor.category.fields.filter((field) => field.id !== fieldEditor.field?.id).map((field) => field.label.toLowerCase())}
          onClose={() => setFieldEditor(null)}
          onSaved={handleFieldSaved}
        />
      )}
    </>
  )
}
