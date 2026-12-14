/**
 * Purpose: The two Home shortcuts (V4.1 .quick-access): Organization setup and Employee directory.
 * The setup card shows real progress only when the backend reports it.
 */
import { ChevronRight, Settings, Users } from 'lucide-react'
import { Link } from 'react-router'

function QuickCard({ to, icon: Icon, title, text }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3.5 rounded-lg border border-line bg-surface p-[18px] text-ink transition-colors duration-150 hover:border-primary-muted hover:bg-surface-hover"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-[7px] bg-selected text-primary">
        <Icon aria-hidden="true" size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block font-semibold">{title}</strong>
        <span className="mt-1 block text-xs text-ink-2">{text}</span>
      </span>
      <ChevronRight aria-hidden="true" size={18} className="text-ink-2" />
    </Link>
  )
}

/** @param {{ setupPath: string, employeesPath: string, setupStatus?: { completed: boolean, reviewedCount: number } }} props */
export function QuickAccess({ setupPath, employeesPath, setupStatus }) {
  let setupText = 'Review your departments, designations and employee fields.'
  if (setupStatus?.completed) setupText = 'Manage your company settings'
  else if (setupStatus) setupText = `Resume setup · ${setupStatus.reviewedCount} of 4 reviewed`

  return (
    <section aria-labelledby="quick-access-heading">
      <h2 id="quick-access-heading" className="text-[17px] font-bold tracking-tight text-ink">
        Quick access
      </h2>
      <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
        <QuickCard to={setupPath} icon={Settings} title="Organization setup" text={setupText} />
        <QuickCard to={employeesPath} icon={Users} title="Employee directory" text="Find and view people in your organization." />
      </div>
    </section>
  )
}
