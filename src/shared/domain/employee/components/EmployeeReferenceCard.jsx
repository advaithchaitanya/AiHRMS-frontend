/**
 * Purpose: Compact clickable reference to another employee (V4.1 .employee-ref-card): avatar,
 * name and code. The caller supplies the link target so shared code never imports Core routes.
 */
import { Link } from 'react-router'
import { Avatar } from '../../../ui/data-display/Avatar.jsx'
import { formatPersonName, getInitials } from '../../../utils/getInitials.js'

/** @param {{ person: { firstName: string, middleName?: string, lastName: string, code?: string }, to: string }} props */
export function EmployeeReferenceCard({ person, to }) {
  return (
    <Link
      to={to}
      className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-md border border-line bg-canvas px-2.5 py-[7px] text-left text-ink transition-colors duration-150 hover:border-selected-border hover:bg-selected hover:text-primary-hover"
    >
      <Avatar initials={getInitials(person.firstName, person.lastName)} size="sm" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{formatPersonName(person)}</span>
      {person.code && <span className="text-[11px] font-normal text-ink-2">{person.code}</span>}
    </Link>
  )
}
