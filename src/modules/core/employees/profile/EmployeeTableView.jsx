/**
 * Purpose: Table view of one employee: a field/value table per field section, and one table per
 * collection category with a column per configured field and a row per record. Missing values read
 * "Not provided"; empty categories explain why they are empty.
 */
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { DataTable } from '../../../../shared/ui/data-display/DataTable.jsx'
import { FieldValueRenderer } from '../../../../shared/domain/fields/components/FieldValueRenderer.jsx'
import { employeeProfilePath } from '../../paths.js'
import { employeeFieldValue } from '../utils/resolveProfileSections.js'

const renderValue = (field, value) => <FieldValueRenderer field={field} value={value} employeeLink={employeeProfilePath} />

function FieldsTable({ section, profile }) {
  return (
    <DataTable
      caption={section.title}
      columns={[
        { key: 'label', header: 'Field', headerClassName: 'w-1/3', className: 'font-medium text-ink-2 [overflow-wrap:anywhere]', render: (field) => field.label },
        { key: 'value', header: 'Value', render: (field) => renderValue(field, employeeFieldValue(field, profile)) },
      ]}
      rows={section.fields}
      getRowKey={(field) => field.id}
    />
  )
}

function CollectionTable({ section }) {
  if (section.fields.length === 0) return <EmptyState title="No fields are configured for this category" />
  return (
    <DataTable
      caption={section.title}
      columns={section.fields.map((field) => ({ key: field.id, header: field.label, className: 'min-w-40', render: (record) => renderValue(field, record.values[field.id]) }))}
      rows={section.records}
      getRowKey={(record) => record.id}
      empty={<EmptyState title="No records yet" />}
    />
  )
}

/** @param {{ sections: object[], profile: object }} props */
export function EmployeeTableView({ sections, profile }) {
  return (
    <div className="mt-5 flex flex-col gap-6">
      {sections.map((section) => (
        <section key={section.id} aria-label={section.title}>
          <h2 className="mb-2.5 text-base font-semibold text-ink [overflow-wrap:anywhere]">{section.title}</h2>
          {section.type === 'fields' ? <FieldsTable section={section} profile={profile} /> : <CollectionTable section={section} />}
        </section>
      ))}
    </div>
  )
}
