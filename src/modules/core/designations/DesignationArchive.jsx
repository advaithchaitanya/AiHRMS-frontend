/**
 * Purpose: Archive and restore dialogs for a designation: where its employees can go, and why a restore
 * can be refused.
 */
import { lookupDesignations } from '../../../shared/domain/organization/organizationLookup.api.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { ArchiveDrawer } from '../components/ArchiveDrawer.jsx'
import { RestoreDialog } from '../components/RestoreDialog.jsx'
import { archiveDesignation, previewDesignationArchive, restoreDesignation } from './designations.api.js'

/** @param {{ designation: { id: string, name: string }, onClose: () => void, onReload: () => void, onArchived: () => void }} props */
export function DesignationArchiveDrawer({ designation, onClose, onReload, onArchived }) {
  const lookup = useApiQuery((signal) => lookupDesignations(signal), ['designations-lookup'])
  const groups = [
    {
      key: 'employees',
      param: 'reassignEmployeesTo',
      noun: ['active employee', 'active employees'],
      detachLabel: 'No designation',
      detachEffect: 'will no longer have a designation',
      options: (lookup.data ?? []).filter((item) => item.id !== designation.id).map((item) => ({ value: item.id, label: item.name })),
    },
  ]
  return (
    <ArchiveDrawer
      noun="designation"
      name={designation.name}
      loadPreview={(signal) => previewDesignationArchive(designation.id, signal)}
      groups={groups}
      targets={lookup}
      onArchive={async (moves) => {
        await archiveDesignation(designation.id, moves)
        onArchived()
      }}
      onClose={onClose}
      onReload={onReload}
    />
  )
}

/** @param {{ designation: object, onClose: () => void, onReload: () => void, onRestored: () => void }} props */
export function DesignationRestoreDialog({ designation, onClose, onReload, onRestored }) {
  return (
    <RestoreDialog
      noun="designation"
      name={designation.name}
      description="It can be used in forms again. Employees who were moved keep their current designation."
      explain={(error) => (error.code === 'NAME_TAKEN' ? `Another designation is now called "${designation.name}". Rename that one first, then restore this one.` : undefined)}
      onRestore={async () => {
        await restoreDesignation(designation.id)
        onRestored()
      }}
      onClose={onClose}
      onReload={onReload}
    />
  )
}
