/**
 * Purpose: Renders any configured field's value read-only: "Not provided" for missing values, blue
 * tags for multi-select, a reference card for related employees, file metadata rows for uploads,
 * and a safe fallback for unsupported types. One dispatcher for every type.
 */
import { FileText } from 'lucide-react'
import { formatFileSize } from '../../../utils/formatFileSize.js'
import { Tag } from '../../../ui/data-display/Tag.jsx'
import { EmployeeReferenceCard } from '../../employee/components/EmployeeReferenceCard.jsx'
import { normalizeFieldValue } from '../utils/normalizeFieldValue.js'

const Note = ({ children }) => <span className="ml-1 text-xs font-normal text-ink-2">({children})</span>

/** @param {{ field: object, value: unknown, employeeLink: (id: string) => string }} props */
export function FieldValueRenderer({ field, value, employeeLink }) {
  const display = normalizeFieldValue(field, value)

  switch (display.kind) {
    case 'missing':
      return <span className="font-normal text-ink-2 italic">Not provided</span>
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
      return (
        <ul className="flex flex-col gap-1.5">
          {display.files.map((file) => (
            <li key={file.id} className="flex flex-wrap items-center gap-[7px] rounded-md border border-line bg-canvas px-3 py-2.5 text-xs font-normal">
              <FileText aria-hidden="true" size={16} className="text-primary" />
              <span className="min-w-[60px] flex-1 font-medium [overflow-wrap:anywhere] text-ink">{file.name}</span>
              {file.sizeBytes !== null && <span className="text-ink-2">{formatFileSize(file.sizeBytes)}</span>}
              <span className="text-ink-2">Preview and download aren't available yet</span>
            </li>
          ))}
        </ul>
      )
    default:
      return <span className="font-normal text-ink-2 italic">Unsupported field type, value not shown</span>
  }
}
