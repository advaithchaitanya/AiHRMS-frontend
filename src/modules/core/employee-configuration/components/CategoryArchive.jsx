/**
 * Purpose: Archived collection categories (paged, with restore) and the archive and restore dialogs of a
 * category. Its fields and records keep their own state and are only hidden with it.
 */
import { Archive, ArchiveRestore } from 'lucide-react'
import { usePagedQuery } from '../../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { PagedTable } from '../../../../shared/ui/data-display/PagedTable.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { ArchiveDialog } from '../../components/ArchiveDialog.jsx'
import { RestoreDialog } from '../../components/RestoreDialog.jsx'
import { actionsColumn, archivedColumn } from '../../components/recordColumns.jsx'
import { archiveCategory, listArchivedCategories, previewCategoryArchive, restoreCategory } from '../fieldConfiguration.api.js'

/** @param {{ version: number, onRestore: (category: object) => void }} props */
export function ArchivedCategoriesTable({ version, onRestore }) {
  const query = usePagedQuery((page, signal) => listArchivedCategories({ page }, signal), ['categories-archived'], version)
  const columns = [
    { key: 'label', header: 'Category', className: 'min-w-32 font-medium text-ink [overflow-wrap:anywhere]', render: (row) => row.label },
    { key: 'key', header: 'Key', className: 'min-w-32 [overflow-wrap:anywhere]', render: (row) => row.key },
    archivedColumn,
    actionsColumn((row) => (
      <Button size="sm" icon={ArchiveRestore} aria-label={`Restore ${row.label}`} onClick={() => onRestore(row)}>
        Restore
      </Button>
    )),
  ]
  return (
    <PagedTable
      caption="Archived categories"
      query={query}
      columns={columns}
      noun={['archived category', 'archived categories']}
      empty={<EmptyState icon={Archive} title="No archived categories" description="Categories you archive appear here and can be restored." />}
    />
  )
}

const count = (number, noun) => `${number} ${noun}${number === 1 ? '' : 's'}`

/** @param {{ category: object, onClose: () => void, onReload: () => void, onArchived: () => void }} props */
export function CategoryArchiveDialog({ category, onClose, onReload, onArchived }) {
  return (
    <ArchiveDialog
      noun="category"
      name={category.label}
      loadPreview={(signal) => previewCategoryArchive(category.id, signal)}
      describe={({ activeFields, records }) => [
        activeFields + records === 0
          ? 'It has no fields or records.'
          : `Its ${count(activeFields, 'field')} and ${count(records, 'record')} are kept, but hidden until you restore the category.`,
      ]}
      onArchive={async () => {
        await archiveCategory(category.id)
        onArchived()
      }}
      onClose={onClose}
      onReload={onReload}
    />
  )
}

/** @param {{ category: object, onClose: () => void, onReload: () => void, onRestored: () => void }} props */
export function CategoryRestoreDialog({ category, onClose, onReload, onRestored }) {
  return (
    <RestoreDialog
      noun="category"
      name={category.label}
      description="Its fields and records appear again. Those that were archived on their own stay archived."
      explain={(error) => (error.code === 'NAME_TAKEN' ? `Another category is now called "${category.label}". Rename that one first, then restore this one.` : undefined)}
      onRestore={async () => {
        await restoreCategory(category.id)
        onRestored()
      }}
      onClose={onClose}
      onReload={onReload}
    />
  )
}
