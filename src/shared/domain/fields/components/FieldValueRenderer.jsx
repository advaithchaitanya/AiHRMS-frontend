/**
 * Purpose: Renders any configured field's value read-only: "Not provided" for missing values ("Not
 * assigned" for a department, designation or person), blue tags for multi-select, a reference card for related employees, files to view and download,
 * and a safe fallback for unsupported types. One dispatcher for every type.
 */
import { Tag } from '../../../ui/data-display/Tag.jsx'
import { EmployeeReferenceCard } from '../../employee/components/EmployeeReferenceCard.jsx'
import { normalizeFieldValue } from '../utils/normalizeFieldValue.js'
import { FieldFiles } from './FieldFiles.jsx'

const Note = ({ children }) => <span className="ml-1 text-xs font-normal text-ink-2">({children})</span>

/**
 * @param {{ field: object, value: unknown, employeeLink: (id: string) => string, filePath: (field: object, file: object) => string }} props
 *   filePath: a file's path below the API base.
 */
export function FieldValueRenderer({ field, value, employeeLink, filePath }) {
  const display = normalizeFieldValue(field, value)

  switch (display.kind) {
    case 'missing':
      return <span className="font-normal text-ink-2 italic">{field.kind === 'relationship' ? 'Not assigned' : 'Not provided'}</span>
    case 'text':
      return (
        <span className="[overflow-wrap:anywhere]">
          {display.text}
          {display.note && <Note>{display.note}</Note>}
        </span>
      )
    case 'tags':
      return (
        <span className="flex flex-wrap gap-[5px]">
          {display.items.map((item, index) => (
            <Tag key={`${item.label}-${index}`} tone="primary">
              {item.label}
              {item.note && ` (${item.note})`}
            </Tag>
          ))}
        </span>
      )
    case 'employee':
      return <EmployeeReferenceCard person={display.person} to={employeeLink(display.person.id)} />
    case 'files':
      return <FieldFiles files={display.files} pathOf={(file) => filePath(field, file)} />
    default:
      return <span className="font-normal text-ink-2 italic">Unsupported field type, value not shown</span>
  }
}
