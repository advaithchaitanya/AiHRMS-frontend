/**
 * Purpose: An employee's employment status as a small colored tag; renders nothing without a status.
 */
import { Tag } from '../../../../shared/ui/data-display/Tag.jsx'
import { EMPLOYMENT_STATUSES, statusLabel } from './employmentStatus.js'

export function EmploymentStatusTag({ status }) {
  if (!status) return null
  return <Tag tone={EMPLOYMENT_STATUSES[status]?.tone}>{statusLabel(status)}</Tag>
}
