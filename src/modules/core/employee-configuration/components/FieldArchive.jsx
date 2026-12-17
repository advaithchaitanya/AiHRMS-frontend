/**
 * Purpose: Archive and restore dialogs of a custom employee field or collection field. Archiving keeps
 * every value; only clearing (ClearFieldDrawer) removes them.
 */
import { ArchiveDialog } from '../../components/ArchiveDialog.jsx'
import { RestoreDialog } from '../../components/RestoreDialog.jsx'
import { archiveField, previewFieldArchive, restoreField } from '../fieldConfiguration.api.js'

/** "1 employee", "3 records" */
export const countRows = (count, categoryId) => `${count} ${categoryId ? 'record' : 'employee'}${count === 1 ? '' : 's'}`

/** @param {{ categoryId: string|null, field: object, onClose: () => void, onReload: () => void, onArchived: () => void }} props */
export function FieldArchiveDialog({ categoryId, field, onClose, onReload, onArchived }) {
  const describe = ({ rowsWithValues }) => [
    rowsWithValues === 0
      ? `No ${categoryId ? 'record' : 'employee'} has a value for this field.`
      : `${countRows(rowsWithValues, categoryId)} ${rowsWithValues === 1 ? 'has' : 'have'} a value. It is kept, but hidden until you restore the field.`,
    ...(field.type === 'FILE_UPLOAD' && rowsWithValues > 0 ? ["Its files can't be opened or downloaded until then."] : []),
    'An archived field still uses its slot.',
  ]
  return (
    <ArchiveDialog
      noun="field"
      name={field.label}
      loadPreview={(signal) => previewFieldArchive(categoryId, field.id, signal)}
      describe={describe}
      onArchive={async () => {
        await archiveField(categoryId, field.id)
        onArchived()
      }}
      onClose={onClose}
      onReload={onReload}
    />
  )
}

/** @param {{ categoryId: string|null, field: object, onClose: () => void, onReload: () => void, onRestored: () => void }} props */
export function FieldRestoreDialog({ categoryId, field, onClose, onReload, onRestored }) {
  function explain(error) {
    if (error.code === 'NAME_TAKEN') return `Another active field is now called "${field.label}". Rename that one first, then restore this one.`
    if (error.code === 'FIELD_CLEARED') return "This field has been cleared by someone else, so it can't be restored."
    if (error.code === 'CATEGORY_ARCHIVED') return 'Its category has been archived. Restore the category first.'
    return undefined
  }
  return (
    <RestoreDialog
      noun="field"
      name={field.label}
      description={`It appears on ${categoryId ? 'records' : 'employee profiles'} and in forms again, with the values it had.`}
      explain={explain}
      onRestore={async () => {
        await restoreField(categoryId, field.id)
        onRestored()
      }}
      onClose={onClose}
      onReload={onReload}
    />
  )
}
