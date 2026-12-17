/**
 * Purpose: Every active department as a nested list that opens and closes, with edit and archive. A
 * search keeps the matching departments and the ones above them.
 */
import { Archive, ChevronDown, ChevronRight, Network, Pencil } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { IconButton } from '../../../shared/ui/buttons/IconButton.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { getDepartmentTree } from './departments.api.js'

/** Departments by parent id (null = top level), limited to the search's matches and everything above them. */
function buildTree(departments, search) {
  const byId = new Map(departments.map((item) => [item.id, item]))
  let visible = departments
  if (search) {
    const keep = new Set()
    for (const item of departments) {
      if (!item.name.toLowerCase().includes(search.toLowerCase())) continue
      for (let node = item; node && !keep.has(node.id); node = byId.get(node.parentId)) keep.add(node.id)
    }
    visible = departments.filter((item) => keep.has(item.id))
  }
  const children = new Map()
  for (const item of visible) {
    const parentId = byId.has(item.parentId) ? item.parentId : null
    children.set(parentId, [...(children.get(parentId) ?? []), item])
  }
  return { children, total: visible.length }
}

/** @param {{ search: string, version: number, onEdit: (department: object) => void, onArchive: (department: object) => void }} props */
export function DepartmentTree({ search, version, onEdit, onArchive }) {
  const query = useApiQuery((signal) => getDepartmentTree(signal), ['department-tree', version])
  const [closed, setClosed] = useState(() => new Set())
  const { children, total } = useMemo(() => buildTree(query.data ?? [], search), [query.data, search])

  if (query.loading && !query.data) return <LoadingSpinner label="Loading departments…" />
  if (query.error) return <ErrorState error={query.error} onRetry={query.reload} />

  function toggle(id) {
    setClosed((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  const renderLevel = (parentId, depth) => (
    <ul>
      {(children.get(parentId) ?? []).map((item) => {
        const hasChildren = children.has(item.id)
        const open = Boolean(search) || !closed.has(item.id)
        return (
          <li key={item.id}>
            {/* Deep levels stop moving right, so names stay readable on a phone. */}
            <div className="flex items-center gap-1 border-b border-line-soft py-1.5 pr-2 hover:bg-surface-hover" style={{ paddingLeft: 8 + Math.min(depth, 8) * 22 }}>
              {hasChildren ? (
                <IconButton
                  icon={open ? ChevronDown : ChevronRight}
                  size={16}
                  label={`${open ? 'Close' : 'Open'} ${item.name}`}
                  aria-expanded={open}
                  disabled={Boolean(search)}
                  onClick={() => toggle(item.id)}
                />
              ) : (
                <span aria-hidden="true" className="w-[30px] shrink-0" />
              )}
              <span className="min-w-0 flex-1 text-[13px] font-medium text-ink [overflow-wrap:anywhere]">{item.name}</span>
              <IconButton icon={Pencil} size={16} label={`Edit ${item.name}`} onClick={() => onEdit(item)} />
              <IconButton icon={Archive} size={16} label={`Archive ${item.name}`} onClick={() => onArchive(item)} />
            </div>
            {hasChildren && open && renderLevel(item.id, depth + 1)}
          </li>
        )
      })}
    </ul>
  )

  let body
  if (total > 0) body = renderLevel(null, 0)
  else if (search) body = <EmptyState title="No matching departments" description="The tree is searched by name only." />
  else body = <EmptyState icon={Network} title="No departments yet" description="Add your first department to start shaping your organization." />

  return (
    <>
      <div className="overflow-hidden rounded-[7px] border border-line bg-surface" aria-busy={query.loading || undefined}>
        {body}
      </div>
      <p role="status" className="mt-3 text-xs text-ink-2">
        {total} {total === 1 ? 'department' : 'departments'}
        {search && total > 0 && ', including the ones above each match'}
      </p>
    </>
  )
}
