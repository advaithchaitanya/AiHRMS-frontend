/**
 * Purpose: Departments setup page (V4.1): the table, tree and archived views (?view=), server-side
 * search, add/edit, archive and restore, and the setup-task footer.
 */
import { Archive, Network, Plus, Table2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { useDebounce } from '../../../shared/hooks/useDebounce.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { SearchInput } from '../../../shared/ui/inputs/SearchInput.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { ViewSwitch } from '../../../shared/ui/navigation/ViewSwitch.jsx'
import { CORE_PATHS } from '../paths.js'
import { SetupTaskFooter } from '../setup/components/SetupTaskFooter.jsx'
import { DepartmentArchiveDrawer, DepartmentRestoreDialog } from './DepartmentArchive.jsx'
import { DepartmentForm } from './DepartmentForm.jsx'
import { DepartmentTree } from './DepartmentTree.jsx'
import { ArchivedDepartmentsTable, DepartmentsTable } from './DepartmentsTable.jsx'
import { DEPARTMENTS_AVAILABLE, getDepartment } from './departments.api.js'

const VIEWS = [
  { value: 'table', label: 'Table', icon: Table2 },
  { value: 'tree', label: 'Tree', icon: Network },
  { value: 'archived', label: 'Archived', icon: Archive },
]

export function DepartmentsPage() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view = VIEWS.some((item) => item.value === params.get('view')) ? params.get('view') : 'table'
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [version, setVersion] = useState(0)
  // null: closed; { type: 'form' | 'archive' | 'restore', department: object | null (adding) }
  const [dialog, setDialog] = useState(null)
  const open = (type, department = null) => setDialog({ type, department })
  const close = () => setDialog(null)

  /** Closes the dialog and loads the list again. */
  function finish(message) {
    close()
    setVersion((current) => current + 1)
    if (message) toast.show(message)
  }

  // The tree has only names, so the rest is loaded before editing.
  async function editFromTree({ id }) {
    try {
      open('form', await getDepartment(id))
    } catch (error) {
      toast.show(error?.message || "The department couldn't be opened. Try again.", 'error')
    }
  }

  const list = { search: debouncedSearch, version }
  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Departments' }]}
        title="Departments"
        description="Manage your organization's departments and hierarchy."
      />

      <div className="mt-6 mb-3.5 flex flex-wrap items-center gap-3">
        <SearchInput className="max-w-[340px] flex-1 basis-60" label="Search departments" maxLength={100} value={search} onChange={setSearch} disabled={!DEPARTMENTS_AVAILABLE} />
        <ViewSwitch label="View" views={VIEWS} value={view} onChange={(next) => setParams(next === 'table' ? {} : { view: next }, { replace: true })} />
        <span className="hidden flex-1 sm:block" />
        <Button variant="primary" icon={Plus} onClick={() => open('form')} disabled={!DEPARTMENTS_AVAILABLE} title={DEPARTMENTS_AVAILABLE ? undefined : "Departments can't be added until the backend provides them."}>
          Add department
        </Button>
      </div>

      {view === 'table' && <DepartmentsTable {...list} onEdit={(row) => open('form', row)} onArchive={(row) => open('archive', row)} />}
      {view === 'tree' && <DepartmentTree {...list} onEdit={editFromTree} onArchive={(row) => open('archive', row)} />}
      {view === 'archived' && <ArchivedDepartmentsTable {...list} onRestore={(row) => open('restore', row)} />}

      <SetupTaskFooter taskKey="departments" />

      {dialog?.type === 'form' && (
        <DepartmentForm department={dialog.department} onClose={close} onReload={() => finish()} onSaved={(saved, editing) => finish(editing ? `${saved.name} updated.` : `${saved.name} created.`)} />
      )}
      {dialog?.type === 'archive' && (
        <DepartmentArchiveDrawer department={dialog.department} onClose={close} onReload={() => finish()} onArchived={() => finish(`${dialog.department.name} archived.`)} />
      )}
      {dialog?.type === 'restore' && (
        <DepartmentRestoreDialog
          department={dialog.department}
          onClose={close}
          onReload={() => finish()}
          onRestored={(headCleared) => finish(`${dialog.department.name} restored.${headCleared ? ` ${headCleared} is no longer active, so it has no head now.` : ''}`)}
        />
      )}
    </>
  )
}
