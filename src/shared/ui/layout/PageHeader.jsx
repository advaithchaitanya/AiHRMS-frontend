/**
 * Purpose: Standard page heading block: optional breadcrumbs, the page title (h1), a short
 * description and right-aligned actions.
 */
import { Breadcrumbs } from '../navigation/Breadcrumbs.jsx'

/**
 * @param {{ title: string, description?: string, breadcrumbs?: { label: string, to?: string }[],
 *           actions?: import('react').ReactNode }} props
 */
export function PageHeader({ title, description, breadcrumbs, actions }) {
  return (
    <header>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="mb-[7px] text-2xl leading-tight font-bold tracking-[-0.7px] text-ink sm:text-[28px]">{title}</h1>
          {description && <p className="text-[13px] text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  )
}
