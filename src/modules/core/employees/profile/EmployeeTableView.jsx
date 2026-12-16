/**
 * Purpose: Table view of one employee: a field/value table per field section, and the records of each
 * collection category as a table. Missing values read "Not provided".
 */
import { DataTable } from '../../../../shared/ui/data-display/DataTable.jsx'
import { FieldValueRenderer } from '../../../../shared/domain/fields/components/FieldValueRenderer.jsx'
import { employeeProfilePath } from '../../paths.js'
import { employeeFilePath } from '../employees.api.js'
import { CollectionRecords } from '../records/CollectionRecords.jsx'
import { employeeFieldValue } from '../utils/resolveProfileSections.js'

function FieldsTable({ section, profile }) {
  return (
    <DataTable
      caption={section.title}
      columns={[
        { key: 'label', header: 'Field', headerClassName: 'w-1/3', className: 'font-medium text-ink-2 [overflow-wrap:anywhere]', render: (field) => field.label },
        { key: 'value', header: 'Value', render: (field) => <FieldValueRenderer field={field} value={employeeFieldValue(field, profile)} employeeLink={employeeProfilePath} filePath={employeeFilePath(profile.id)} /> },
      ]}
      rows={section.fields}
      getRowKey={(field) => field.id}
    />
  )
}

/** @param {{ sections: object[], profile: object, reloading: boolean, onReload: () => void }} props */
export function EmployeeTableView({ sections, profile, reloading, onReload }) {
  return (
    <div className="mt-5 flex flex-col gap-6">
      {sections.map((section) => (
        <section key={section.id} aria-label={section.title}>
          <h2 className="mb-2.5 text-base font-semibold text-ink [overflow-wrap:anywhere]">{section.title}</h2>
          {section.type === 'fields' ? (
            <FieldsTable section={section} profile={profile} />
          ) : (
            <CollectionRecords employeeId={profile.id} section={section} layout="table" reloading={reloading} onReload={onReload} />
          )}
        </section>
      ))}
    </div>
  )
}
