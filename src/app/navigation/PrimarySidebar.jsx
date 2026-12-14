/**
 * Purpose: Permanent primary sidebar (V4.1 .primary-side): product mark, Home / Setup / Employees,
 * a collapse toggle (216px ↔ 72px) and the signed-in administrator. Narrow screens always use
 * the compact width.
 */
import { ChevronRight, Layers, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NavLink } from 'react-router'
import { useSession } from '../../auth/useSession.js'
import { Avatar } from '../../shared/ui/data-display/Avatar.jsx'
import { cx } from '../../shared/utils/cx.js'
import { formatPersonName, getInitials } from '../../shared/utils/getInitials.js'
import { PRIMARY_NAVIGATION } from './navigation.config.js'

export function PrimarySidebar({ collapsed, onToggle }) {
  const { user } = useSession()
  const name = formatPersonName(user)
  // Labels are visually hidden when collapsed, and below lg where the sidebar is always compact.
  const labelClass = collapsed ? 'sr-only' : 'sr-only lg:not-sr-only'

  return (
    <aside
      aria-label="Main navigation"
      className={cx(
        'sticky top-0 flex h-screen shrink-0 flex-col border-r border-line bg-surface px-2 pt-[22px] pb-4 transition-[width] duration-200 ease-out',
        collapsed ? 'w-(--sidebar-collapsed-width) lg:px-2.5' : 'w-(--sidebar-collapsed-width) lg:w-(--sidebar-width) lg:px-[13px]',
      )}
    >
      <div className={cx('mb-6 flex items-center gap-2.5 border-b border-line-soft pb-[22px]', collapsed ? 'justify-center' : 'justify-center lg:justify-start lg:px-2')}>
        <span className="grid size-[34px] shrink-0 place-items-center rounded-[7px] bg-primary text-white">
          <Layers aria-hidden="true" size={22} />
        </span>
        <span className={cx('text-[19px] font-bold tracking-[-0.5px] text-ink', labelClass)}>HRMS</span>
      </div>

      <p className={cx('mx-2.5 mb-[9px] text-[11px] font-semibold tracking-[0.8px] text-ink-2 uppercase', labelClass)}>Workspace</p>
      <nav aria-label="Primary">
        <ul className="flex flex-col gap-[5px]">
          {PRIMARY_NAVIGATION.map((entry) => (
            <li key={entry.id}>
              <NavLink
                to={entry.to}
                title={entry.label}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-[11px] rounded-md py-3 text-[13px] font-medium transition-colors duration-150',
                    collapsed ? 'justify-center px-1.5' : 'justify-center px-1.5 lg:justify-start lg:px-[11px]',
                    isActive ? 'bg-primary-soft font-semibold text-primary-hover shadow-[inset_3px_0_var(--color-primary)]' : 'text-ink-body hover:bg-hover',
                  )
                }
              >
                <entry.icon aria-hidden="true" size={19} strokeWidth={1.75} />
                <span className={labelClass}>{entry.label}</span>
                {entry.hasSecondary && !collapsed && <ChevronRight aria-hidden="true" size={14} className="ml-auto hidden lg:block" />}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className={cx(
          'mt-auto mb-3.5 hidden items-center gap-[11px] rounded-md py-3 text-[13px] font-medium text-ink-body transition-colors duration-150 hover:bg-hover lg:flex',
          collapsed ? 'justify-center px-1.5' : 'px-[11px]',
        )}
      >
        {collapsed ? <PanelLeftOpen aria-hidden="true" size={19} strokeWidth={1.75} /> : <PanelLeftClose aria-hidden="true" size={19} strokeWidth={1.75} />}
        {!collapsed && <span>Collapse</span>}
      </button>

      <div className={cx('flex items-center gap-[9px] border-t border-line-soft pt-4 max-lg:mt-auto', collapsed ? 'justify-center' : 'justify-center lg:justify-start lg:px-2')}>
        <Avatar initials={getInitials(user?.firstName, user?.lastName)} photoUrl={user?.photoUrl} />
        <div className={cx('min-w-0', labelClass)}>
          <strong className="block truncate text-xs text-ink" title={name}>
            {name || user?.email}
          </strong>
          <small className="block text-[11px] text-ink-2">Tenant administrator</small>
        </div>
      </div>
    </aside>
  )
}
