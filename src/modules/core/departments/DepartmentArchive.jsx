/**
 * Purpose: Archive and restore dialogs for a department: where its sub-departments and employees can go,
 * and why a restore can be refused.
 */
import { collectDescendantIds, lookupDepartments } from '../../../shared/domain/organization/organizationLookup.api.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { ArchiveDrawer } from '../components/ArchiveDrawer.jsx'
import { RestoreDialog } from '../components/RestoreDialog.jsx'
import { archiveDepartment, previewDepartmentArchive, restoreDepartment } from './departments.api.js'

/** @param {{ department: { id: string, name: string }, onClose: () => void, onReload: () => void, onArchived: () => void }} props */
export function DepartmentArchiveDrawer({ department, onClose, onReload, onArchived }) {
  const lookup = useApiQuery((signal) => lookupDepartments(signal), ['departments-lookup'])
  const departments = lookup.data ?? []
  const below = collectDescendantIds(departments, department.id) // includes the department itself
  const toOptions = (list) => list.map((item) => ({ value: item.id, label: item.name }))

  const groups = [
    {
      key: 'childDepartments',
      param: 'reassignChildDepartmentsTo',
      noun: ['sub-department', 'sub-departments'],
      detachLabel: 'No parent (top level)',
      detachEffect: 'will become top level',
      options: toOptions(departments.filter((item) => !below.has(item.id))),
    },
    {
      key: 'employees',
      param: 'reassignEmployeesTo',
      noun: ['active employee', 'active employees'],
      detachLabel: 'No department',
      detachEffect: 'will no longer have a department',
      options: toOptions(departments.filter((item) => item.id !== department.id)),
    },
  ]

  return (
    <ArchiveDrawer
      noun="department"
      name={department.name}
      note="Designations limited to this department aren't changed. Edit them if they should be used elsewhere."
      loadPreview={(signal) => previewDepartmentArchive(department.id, signal)}
      groups={groups}
      targets={lookup}
      onArchive={async (moves) => {
        await archiveDepartment(department.id, moves)
        onArchived()
      }}
      onClose={onClose}
      onReload={onReload}
    />
  )
}

/** @param {{ department: object, onClose: () => void, onReload: () => void, onRestored: (headCleared: string|null) => void }} props */
export function DepartmentRestoreDialog({ department, onClose, onReload, onRestored }) {
  function explain(error) {
    if (error.code === 'NAME_TAKEN') return `Another department is now called "${department.name}". Rename that one first, then restore this one.`
    if (error.code === 'ARCHIVED_REFERENCE') return `Its parent department, "${error.details?.department?.name ?? department.parent?.name}", is archived too. Restore that one first.`
    return undefined
  }
  return (
    <RestoreDialog
      noun="department"
      name={department.name}
      description="It can be used in forms again. Sub-departments and employees that were moved stay where they are."
      explain={explain}
      onRestore={async () => onRestored((await restoreDepartment(department.id)).headCleared)}
      onClose={onClose}
      onReload={onReload}
    />
  )
}
