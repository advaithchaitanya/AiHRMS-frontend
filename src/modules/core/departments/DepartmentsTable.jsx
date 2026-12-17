/**
 * Purpose: The paged department table: active departments with parent, head, edit and archive, or the
 * archived ones with when and by whom, and restore.
 */
import { Archive, ArchiveRestore, Network, Pencil } from 'lucide-react'
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { IconButton } from '../../../shared/ui/buttons/IconButton.jsx'
import { PagedTable } from '../../../shared/ui/data-display/PagedTable.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { formatPersonName } from '../../../shared/utils/getInitials.js'
import { actionsColumn, archivedColumn, nameColumn } from '../components/recordColumns.jsx'
import { listArchivedDepartments, listDepartments } from './departments.api.js'

const parentColumn = { key: 'parent', header: 'Parent department', render: (row) => row.parent?.name ?? <span className="text-ink-2">Not assigned</span> }
const headColumn = { key: 'head', header: 'Department head', render: (row) => (row.head ? formatPersonName(row.head) : <span className="text-ink-2">Not assigned</span>) }
const noMatch = <EmptyState title="No matching departments" description="Try a different name or description." />

/** @param {{ search: string, version: number, onEdit: (department: object) => void, onArchive: (department: object) => void }} props */
export function DepartmentsTable({ search, version, onEdit, onArchive }) {
  const query = usePagedQuery((page, signal) => listDepartments({ search, page }, signal), ['departments', search], version)
  const columns = [
    nameColumn('Department'),
    parentColumn,
    headColumn,
    actionsColumn((row) => (
      <>
        <IconButton icon={Pencil} size={16} label={`Edit ${row.name}`} onClick={() => onEdit(row)} />
        <IconButton icon={Archive} size={16} label={`Archive ${row.name}`} onClick={() => onArchive(row)} />
      </>
    )),
  ]
  return (
    <PagedTable
      caption="Departments"
      query={query}
      columns={columns}
      noun={['department', 'departments']}
      empty={search ? noMatch : <EmptyState icon={Network} title="No departments yet" description="Add your first department to start shaping your organization." />}
    />
  )
}

/** @param {{ search: string, version: number, onRestore: (department: object) => void }} props */
export function ArchivedDepartmentsTable({ search, version, onRestore }) {
  const query = usePagedQuery((page, signal) => listArchivedDepartments({ search, page }, signal), ['departments-archived', search], version)
  const columns = [
    nameColumn('Department'),
    parentColumn,
    archivedColumn,
    actionsColumn((row) => (
      <Button size="sm" icon={ArchiveRestore} aria-label={`Restore ${row.name}`} onClick={() => onRestore(row)}>
        Restore
      </Button>
    )),
  ]
  return (
    <PagedTable
      caption="Archived departments"
      query={query}
      columns={columns}
      noun={['archived department', 'archived departments']}
      empty={search ? noMatch : <EmptyState icon={Archive} title="No archived departments" description="Departments you archive appear here and can be restored." />}
    />
  )
}
