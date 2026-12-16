/**
 * Purpose: Previous/next page controls under a list. Renders nothing when there is only one page.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../buttons/IconButton.jsx'

/** @param {{ page: number, pageCount: number, onPage: (page: number) => void }} props */
export function Pagination({ page, pageCount, onPage }) {
  if (pageCount <= 1) return null
  return (
    <nav aria-label="Pagination" className="flex items-center justify-end gap-2 py-[13px] text-xs text-ink-2">
      <IconButton icon={ChevronLeft} label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} />
      <span>
        Page {page} of {pageCount}
      </span>
      <IconButton icon={ChevronRight} label="Next page" disabled={page >= pageCount} onClick={() => onPage(page + 1)} />
    </nav>
  )
}
