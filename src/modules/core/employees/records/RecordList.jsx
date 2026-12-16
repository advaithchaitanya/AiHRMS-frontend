/**
 * Purpose: Records of one collection category, as cards (Profile view) or as a table with a column per
 * field (Table view), with their actions and, for archived ones, when and by whom.
 */
import { FieldValueRenderer } from '../../../../shared/domain/fields/components/FieldValueRenderer.jsx'
import { DataTable } from '../../../../shared/ui/data-display/DataTable.jsx'
import { formatDate } from '../../../../shared/utils/formatDate.js'
import { actionsColumn, archivedColumn } from '../../components/recordColumns.jsx'
import { employeeProfilePath } from '../../paths.js'
import { FieldGrid } from '../profile/FieldGrid.jsx'
import { recordFilePath } from './records.api.js'

/**
 * @param {{ layout: 'cards'|'table', employeeId: string, section: object, records: object[], firstNumber?: number, archived?: boolean, busy?: boolean,
 *           empty: import('react').ReactNode, renderActions?: (record: object, number: number) => import('react').ReactNode }} props
 *   firstNumber: the number of the first record shown, on a later page.
 */
export function RecordList({ layout, employeeId, section, records, firstNumber = 1, archived = false, busy, empty, renderActions }) {
  const filePath = (record) => recordFilePath({ employeeId, categoryId: section.categoryId }, record)

  if (layout === 'table') {
    const rows = records.map((record, index) => ({ ...record, number: firstNumber + index }))
    const columns = [
      { key: 'number', header: 'Record', className: 'w-px text-ink-2', render: (row) => row.number },
      ...section.fields.map((field) => ({
        key: field.id,
        header: field.label,
        className: 'min-w-40',
        render: (row) => <FieldValueRenderer field={field} value={row.values[field.id]} employeeLink={employeeProfilePath} filePath={filePath(row)} />,
      })),
      ...(archived ? [archivedColumn] : []),
      ...(renderActions ? [actionsColumn((row) => renderActions(row, row.number))] : []),
    ]
    return <DataTable caption={archived ? `Archived ${section.title} records` : section.title} columns={columns} rows={rows} getRowKey={(row) => row.id} busy={busy} empty={empty} />
  }

  if (records.length === 0) return empty
  return (
    <ol className="flex flex-col gap-3" aria-busy={busy || undefined}>
      {records.map((record, index) => {
        const number = firstNumber + index
        return (
          <li key={record.id} className="rounded-lg border border-line-soft bg-canvas p-4">
            <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink-2 [overflow-wrap:anywhere]">
                Record {number}
                {archived && ` · archived ${formatDate(record.archivedAt)}${record.archivedBy ? ` by ${record.archivedBy}` : ''}`}
              </p>
              {renderActions && <div className="flex">{renderActions(record, number)}</div>}
            </div>
            <FieldGrid fields={section.fields} valueOf={(field) => record.values[field.id]} filePath={filePath(record)} />
          </li>
        )
      })}
    </ol>
  )
}
