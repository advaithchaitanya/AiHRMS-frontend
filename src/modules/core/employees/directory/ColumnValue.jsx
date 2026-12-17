/**
 * Purpose: A field's value in one line of the directory. Long text is cut off; the profile shows all of it.
 */
import { Link } from 'react-router'
import { normalizeFieldValue } from '../../../../shared/domain/fields/utils/normalizeFieldValue.js'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'
import { employeeProfilePath } from '../../paths.js'

const withNote = (text, note) => (note ? `${text} (${note})` : text)

/** @param {{ field: object, value: unknown }} props */
export function ColumnValue({ field, value }) {
  const display = normalizeFieldValue(field, value)

  if (display.kind === 'employee') {
    const { person } = display
    return (
      <Link to={employeeProfilePath(person.id)} className="text-ink hover:text-primary-hover hover:underline">
        {formatPersonName(person)} <span className="text-xs text-ink-2">{person.code}</span>
      </Link>
    )
  }
  if (display.kind === 'text' || display.kind === 'tags') {
    const text = display.kind === 'text' ? withNote(display.text, display.note) : display.items.map((item) => withNote(item.label, item.note)).join(', ')
    return (
      <span title={text} className="block max-w-72 truncate">
        {text}
      </span>
    )
  }
  return <span className="text-ink-2">{display.kind === 'missing' ? (field.kind === 'relationship' ? 'Not assigned' : 'Not provided') : 'Value not shown'}</span>
}
