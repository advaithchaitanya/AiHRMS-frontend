/**
 * Purpose: Route-backed tab bar (V4.1 .tabs): each tab is a link, so tabs survive reloads and
 * browser Back/Forward.
 */
import { NavLink } from 'react-router'
import { cx } from '../../utils/cx.js'

/** @param {{ label: string, tabs: { to: string, label: string }[] }} props  label names the tab list */
export function Tabs({ label, tabs }) {
  return (
    <nav aria-label={label} className="mt-[21px] mb-6 flex gap-7 overflow-x-auto border-b border-line">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            cx(
              'shrink-0 whitespace-nowrap border-b-2 pt-2.5 pb-3 font-medium transition-colors duration-150',
              isActive ? 'border-primary text-primary' : 'border-transparent text-ink-2 hover:text-primary-hover',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
