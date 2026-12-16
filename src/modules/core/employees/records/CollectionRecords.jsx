/**
 * Purpose: One collection category on an employee's profile: its active and archived records and every
 * action on them: add, edit, archive and restore.
 */
import { Archive, ArchiveRestore, FolderOpen, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { isEditableField } from '../../../../shared/domain/fields/utils/fieldFormValues.js'
import { usePagedQuery } from '../../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { Pagination } from '../../../../shared/ui/navigation/Pagination.jsx'
import { ViewSwitch } from '../../../../shared/ui/navigation/ViewSwitch.jsx'
import { RecordDrawer } from './RecordDrawer.jsx'
import { RecordList } from './RecordList.jsx'
import { listArchivedRecords, RECORDS_AVAILABLE } from './records.api.js'
import { RecordStateDialog } from './RecordStateDialog.jsx'

const VIEWS = [
  { value: 'active', label: 'Records', icon: FolderOpen },
  { value: 'archived', label: 'Archived', icon: Archive },
]

function ArchivedRecords({ employeeId, section, layout, version, onRestore }) {
  const at = { employeeId, categoryId: section.categoryId }
  const query = usePagedQuery((page, signal) => listArchivedRecords(at, { page }, signal), ['archived-records', employeeId, section.categoryId], version)
  const { data, loading, error, reload, page, pageCount, setPage } = query
  if (loading && !data) return <LoadingSpinner label="Loading archived records…" />
  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <>
      <RecordList
        layout={layout}
        employeeId={employeeId}
        section={section}
        records={data.items}
        firstNumber={(page - 1) * data.pageSize + 1}
        archived
        busy={loading}
        renderActions={(record, number) => (
          <Button size="sm" icon={ArchiveRestore} aria-label={`Restore ${section.title} record ${number}`} onClick={() => onRestore(record, number)}>
            Restore
          </Button>
        )}
        empty={<EmptyState icon={Archive} title="No archived records" description="Records you archive appear here and can be restored." />}
      />
      <Pagination page={page} pageCount={pageCount} onPage={setPage} />
    </>
  )
}

/**
 * @param {{ employeeId: string, section: object, layout: 'cards'|'table', reloading: boolean, onReload: () => void }} props
 *   section: a collection section from resolveProfileSections(). reloading: until the profile is loaded again,
 *   nothing opens, as it would start from old data.
 */
export function CollectionRecords({ employeeId, section, layout, reloading, onReload }) {
  const toast = useToast()
  const [view, setView] = useState('active')
  const [version, setVersion] = useState(0)
  // null: closed; { type: 'form' | 'archive' | 'restore', record: object | null (adding), number }
  const [dialog, setDialog] = useState(null)
  const open = (type, record = null, number) => setDialog({ type, record, number })
  const close = () => setDialog(null)
  const editable = section.fields.some(isEditableField)

  /** Closes the dialog and loads the records again. */
  function finish(message) {
    close()
    setVersion((current) => current + 1)
    onReload()
    if (message) toast.show(message)
  }

  if (section.fields.length === 0) {
    return <EmptyState icon={FolderOpen} title="No fields are configured for this category" description="Add fields in Collection fields to record information here." />
  }

  const renderActions = (record, number) => (
    <>
      {editable && <IconButton icon={Pencil} size={16} label={`Edit ${section.title} record ${number}`} onClick={() => open('form', record, number)} />}
      <IconButton icon={Archive} size={16} label={`Archive ${section.title} record ${number}`} onClick={() => open('archive', record, number)} />
    </>
  )

  const shared = { employeeId, section, record: dialog?.record, onClose: close, onReload: () => finish() }
  return (
    <>
      {RECORDS_AVAILABLE && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <ViewSwitch label={`Show ${section.title} records`} views={VIEWS} value={view} onChange={setView} />
          <Button
            icon={Plus}
            aria-label={`Add ${section.title} record`}
            disabled={!editable}
            title={editable ? undefined : "This category has no fields that can be filled in here."}
            onClick={() => open('form')}
          >
            Add record
          </Button>
        </div>
      )}

      {view === 'active' ? (
        <RecordList
          layout={layout}
          employeeId={employeeId}
          section={section}
          records={section.records}
          renderActions={RECORDS_AVAILABLE ? renderActions : undefined}
          empty={<EmptyState icon={FolderOpen} title="No records yet" description={`No ${section.title.toLowerCase()} records have been added for this employee.`} />}
        />
      ) : (
        <ArchivedRecords employeeId={employeeId} section={section} layout={layout} version={version} onRestore={(record, number) => open('restore', record, number)} />
      )}

      {!reloading && dialog?.type === 'form' && <RecordDrawer {...shared} onSaved={() => finish(dialog.record ? 'Record updated.' : 'Record added.')} />}
      {!reloading && (dialog?.type === 'archive' || dialog?.type === 'restore') && (
        <RecordStateDialog {...shared} action={dialog.type} number={dialog.number} onDone={() => finish(dialog.type === 'archive' ? 'Record archived.' : 'Record restored.')} />
      )}
    </>
  )
}
