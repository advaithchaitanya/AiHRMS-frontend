/**
 * Purpose: Employee fields tab (V4.1): the tenant's standard fields (with their configured display
 * labels) and custom fields, plus slot capacity, all from the tenant configuration. Custom fields
 * are managed in CustomFieldsSection. Standard fields can't be changed; the drawer for their display label
 * is offered only once the backend allows renaming them (STANDARD_LABEL_EDITING_AVAILABLE).
 */
import { Info, ListPlus, Pencil, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { SetupTaskFooter } from '../../setup/components/SetupTaskFooter.jsx'
import { CustomFieldsSection } from '../components/CustomFieldsSection.jsx'
import { FieldsTable } from '../components/FieldsTable.jsx'
import { StandardFieldDrawer } from '../components/StandardFieldDrawer.jsx'
import { useConfigurationQuery } from '../EmployeeConfigurationPage.jsx'
import { FIELD_EDITING_AVAILABLE, STANDARD_LABEL_EDITING_AVAILABLE } from '../fieldConfiguration.api.js'

const EDITING_REASON = "Field editing isn't available yet: the backend has no field-configuration endpoints."

export function EmployeeFieldsPage() {
  const query = useConfigurationQuery()
  const toast = useToast()
  const [editingStandard, setEditingStandard] = useState(null)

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
    const labels = employeeFields.map((field) => field.label.toLowerCase())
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
            Standard fields are the same for every company, so they can't be changed. Use custom fields for anything else you need.
          </p>
        )}
        <FieldsTable
          caption="Standard employee fields"
          fields={standard}
          showDefaultLabel
          renderActions={STANDARD_LABEL_EDITING_AVAILABLE ? (field) => <IconButton icon={Pencil} size={16} label={`Edit ${field.label}`} onClick={() => setEditingStandard(field)} /> : undefined}
          empty={<EmptyState title="No standard fields reported" />}
        />

        <div className="mt-[22px]">
          <CustomFieldsSection
            heading={<h2 className="text-lg font-bold tracking-tight text-ink">Custom fields</h2>}
            addLabel="Add custom field"
            fields={custom}
            takenLabels={labels}
            capacity={employeeCapacity}
            unavailableReason={EDITING_REASON}
            empty={<EmptyState icon={ListPlus} title="No custom fields configured" description="Custom fields add organization-specific information to employee profiles." />}
            onChanged={query.reload}
          />
        </div>

        {editingStandard && (
          <StandardFieldDrawer field={editingStandard} takenLabels={labels.filter((label) => label !== editingStandard.label.toLowerCase())} onClose={() => setEditingStandard(null)} onSaved={handleStandardSaved} />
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
