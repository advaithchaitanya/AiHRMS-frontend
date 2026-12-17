/**
 * Purpose: Table of configured fields (display label, type and, for standard fields, the underlying
 * field name; for archived ones, when and by whom), with optional row actions. Shared by employee and
 * collection field screens. Unsupported types are flagged instead of guessed.
 */
import { DataTable } from '../../../../shared/ui/data-display/DataTable.jsx'
import { Tag } from '../../../../shared/ui/data-display/Tag.jsx'
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'
import { actionsColumn, archivedColumn } from '../../components/recordColumns.jsx'

/**
 * @param {{ caption: string, fields: object[], showDefaultLabel?: boolean, showArchived?: boolean, busy?: boolean,
 *           empty: import('react').ReactNode, renderActions?: (field: object) => import('react').ReactNode }} props
 */
export function FieldsTable({ caption, fields, showDefaultLabel = false, showArchived = false, busy, empty, renderActions }) {
  const columns = [
    ...(showDefaultLabel
      ? [{ key: 'field', header: 'Field', className: 'font-medium text-ink min-w-32 [overflow-wrap:anywhere]', render: (field) => field.defaultLabel ?? field.label }]
      : []),
    {
      key: 'label',
      header: showDefaultLabel ? 'Display label' : 'Field',
      className: showDefaultLabel ? 'min-w-32 [overflow-wrap:anywhere]' : 'font-medium text-ink min-w-32 [overflow-wrap:anywhere]',
      render: (field) => field.label,
    },
    {
      key: 'type',
      header: 'Type',
      className: 'whitespace-nowrap',
      render: (field) => (
        <Tag tone={field.supported ? 'neutral' : 'primary'}>
          {fieldTypeLabel(field.type, field.kind)}
          {field.options.length > 0 && ` · ${field.options.filter((option) => option.active).length} options`}
        </Tag>
      ),
    },
    ...(showArchived ? [archivedColumn] : []),
    ...(renderActions ? [actionsColumn(renderActions)] : []),
  ]

  return <DataTable caption={caption} columns={columns} rows={fields} getRowKey={(field) => field.id} busy={busy} empty={empty} />
}
