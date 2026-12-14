/**
 * Purpose: Employee fields tab (V4.1): the tenant's standard fields (with their configured display
 * labels) and custom fields, plus slot capacity, all from the tenant configuration. Custom fields
 * are added and edited in a drawer. Standard fields open their own drawer for the display label,
 * whose Save stays disabled with the reason until the backend allows renaming them.
 */
import { Info, ListPlus, Plus, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { SetupTaskFooter } from '../../setup/components/SetupTaskFooter.jsx'
import { FieldCapacityIndicator } from '../components/FieldCapacityIndicator.jsx'
import { FieldEditorDrawer } from '../components/FieldEditorDrawer.jsx'
import { FieldsTable } from '../components/FieldsTable.jsx'
import { STANDARD_LABEL_REASON, StandardFieldDrawer } from '../components/StandardFieldDrawer.jsx'
import { useConfigurationQuery } from '../EmployeeConfigurationPage.jsx'
import { FIELD_EDITING_AVAILABLE, STANDARD_LABEL_EDITING_AVAILABLE } from '../fieldConfiguration.api.js'

const EDITING_REASON = "Field editing isn't available yet: the backend has no field-configuration endpoints."

export function EmployeeFieldsPage() {
  const query = useConfigurationQuery()
  const toast = useToast()
  // undefined = closed, null = adding, object = editing that field
  const [editing, setEditing] = useState(undefined)
  const [editingStandard, setEditingStandard] = useState(null)

  function handleSaved(label, wasEditing) {
    setEditing(undefined)
    toast.show(wasEditing ? `${label} updated.` : `${label} added.`)
    query.reload()
  }

  function handleStandardSaved(label) {
    setEditingStandard(null)
    toast.show(`Display label changed to ${label}.`)
    query.reload()
  }

  let body
  if (query.loading && !query.data) body = <LoadingSpinner label="Loading employee fields…" />
  else if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else {
    const { employeeFields, employeeCapacity, droppedEntries } = query.data
    // Only standard fields carry a default label (API contract §6); custom employee references
    // are relationships too, so `kind` alone can't separate them.
    const standard = employeeFields.filter((field) => field.defaultLabel !== null)
    const custom = employeeFields.filter((field) => field.defaultLabel === null)
    // Labels are unique across standard and custom fields (the backend rejects a standard label too).
    const takenLabels = (except) => employeeFields.filter((field) => field.id !== except?.id).map((field) => field.label.toLowerCase())
    body = (
      <>
        {droppedEntries > 0 && (
          <p role="alert" className="mb-4 flex items-center gap-2 rounded-md border border-warning-soft bg-warning-soft/40 p-3 text-[13px] text-warning-strong">
            <TriangleAlert aria-hidden="true" size={16} />
            Some configuration entries couldn't be read and aren't shown. Contact support before changing fields.
          </p>
        )}
        <div className="mt-[22px] mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight text-ink">Standard fields</h2>
          <span className="text-xs text-ink-2">{standard.length} fields</span>
        </div>
        {!STANDARD_LABEL_EDITING_AVAILABLE && (
          <p className="mb-3 flex items-start gap-2 text-xs text-ink-2">
            <Info aria-hidden="true" size={15} className="mt-px shrink-0 text-ink-3" />
            {STANDARD_LABEL_REASON}
          </p>
        )}
        <FieldsTable
          caption="Standard employee fields"
          fields={standard}
          showDefaultLabel
          onEdit={setEditingStandard}
          empty={<EmptyState title="No standard fields reported" />}
        />

        <div className="mt-[22px] mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight text-ink">Custom fields</h2>
          <Button variant="primary" icon={Plus} disabled={!FIELD_EDITING_AVAILABLE} title={FIELD_EDITING_AVAILABLE ? undefined : EDITING_REASON} onClick={() => setEditing(null)}>
            Add custom field
          </Button>
        </div>
        <FieldsTable
          caption="Custom employee fields"
          fields={custom}
          onEdit={FIELD_EDITING_AVAILABLE ? setEditing : undefined}
          empty={<EmptyState icon={ListPlus} title="No custom fields configured" description="Custom fields add organization-specific information to employee profiles." />}
        />
        <FieldCapacityIndicator capacity={employeeCapacity} />

        {editing !== undefined && (
          <FieldEditorDrawer
            scope="employee"
            field={editing}
            capacity={employeeCapacity}
            takenLabels={takenLabels(editing)}
            onClose={() => setEditing(undefined)}
            onSaved={handleSaved}
          />
        )}
        {editingStandard && (
          <StandardFieldDrawer field={editingStandard} takenLabels={takenLabels(editingStandard)} onClose={() => setEditingStandard(null)} onSaved={handleStandardSaved} />
        )}
      </>
    )
  }

  return (
    <>
      {body}
      <SetupTaskFooter taskKey="employee_fields" note={FIELD_EDITING_AVAILABLE ? undefined : EDITING_REASON} />
    </>
  )
}
