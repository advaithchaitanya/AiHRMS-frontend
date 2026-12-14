/**
 * Purpose: Clickable breadcrumb trail (V4.1 .crumb). Every item but the last links to its route;
 * the last item is the current page.
 */
import { ChevronRight } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router'

/** @param {{ items: { label: string, to?: string }[] }} props */
export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
        {items.map((item, index) => {
          const last = index === items.length - 1
          return (
            <Fragment key={`${item.label}-${index}`}>
              <li className="min-w-0 [overflow-wrap:anywhere]">
                {last || !item.to ? (
                  <span aria-current={last ? 'page' : undefined}>{item.label}</span>
                ) : (
                  <Link to={item.to} className="text-primary hover:underline">
                    {item.label}
                  </Link>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="text-ink-3">
                  <ChevronRight size={13} />
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
