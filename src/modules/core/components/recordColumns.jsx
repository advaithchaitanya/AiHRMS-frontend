/**
 * Purpose: Table columns that departments and designations share: name with description, when and by whom
 * a record was archived, and the row actions.
 */
import { formatDate } from '../../../shared/utils/formatDate.js'

export const nameColumn = (header) => ({
  key: 'name',
  header,
  className: 'font-medium text-ink',
  render: (row) => (
    <>
      <span className="[overflow-wrap:anywhere]">{row.name}</span>
      {row.description && <span className="block text-xs font-normal text-ink-2 [overflow-wrap:anywhere]">{row.description}</span>}
    </>
  ),
})

export const archivedColumn = {
  key: 'archived',
  header: 'Archived',
  render: (row) => (
    <>
      {formatDate(row.archivedAt)}
      {row.archivedBy && <span className="block text-xs text-ink-2 [overflow-wrap:anywhere]">by {row.archivedBy}</span>}
    </>
  ),
}

export const actionsColumn = (render) => ({
  key: 'actions',
  header: <span className="sr-only">Actions</span>,
  className: 'w-px whitespace-nowrap text-right',
  render,
})
