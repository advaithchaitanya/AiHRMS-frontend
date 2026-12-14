/**
 * Purpose: Table of configured fields (display label, type and, for standard fields, the underlying
 * field name), with an optional edit action per row. Shared by employee and collection field
 * screens. Unsupported types are flagged instead of guessed.
 */
import { Pencil } from 'lucide-react'
import { IconButton } from '../../../../shared/ui/buttons/IconButton.jsx'
import { DataTable } from '../../../../shared/ui/data-display/DataTable.jsx'
import { Tag } from '../../../../shared/ui/data-display/Tag.jsx'
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'

/**
 * @param {{ caption: string, fields: object[], showDefaultLabel?: boolean, empty: import('react').ReactNode,
 *           onEdit?: (field: object) => void }} props  onEdit adds an edit button to every row
 */
export function FieldsTable({ caption, fields, showDefaultLabel = false, empty, onEdit }) {
  const columns = [
    ...(showDefaultLabel
      ? [{ key: 'field', header: 'Field', className: 'font-medium text-ink [overflow-wrap:anywhere]', render: (field) => field.defaultLabel ?? field.label }]
      : []),
    {
      key: 'label',
      header: showDefaultLabel ? 'Display label' : 'Field',
      className: showDefaultLabel ? '[overflow-wrap:anywhere]' : 'font-medium text-ink [overflow-wrap:anywhere]',
      render: (field) => field.label,
    },
    {
      key: 'type',
      header: 'Type',
      render: (field) => (
        <Tag tone={field.supported ? 'neutral' : 'primary'}>
          {fieldTypeLabel(field.type, field.kind)}
          {field.options.length > 0 && ` · ${field.options.filter((option) => option.active).length} options`}
        </Tag>
      ),
    },
    ...(onEdit
      ? [
          {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            headerClassName: 'w-11',
            className: 'w-11 text-right',
            render: (field) => <IconButton icon={Pencil} size={16} label={`Edit ${field.label}`} onClick={() => onEdit(field)} />,
          },
        ]
      : []),
  ]

  return <DataTable caption={caption} columns={columns} rows={fields} getRowKey={(field) => field.id} empty={empty} />
}
