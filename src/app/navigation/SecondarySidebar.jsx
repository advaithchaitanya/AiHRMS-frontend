/**
 * Purpose: Contextual secondary navigation (V4.1 Setup sidebar, 232px) shown only inside areas that
 * define one. Below md it becomes a full-width select so small screens keep the same destinations.
 */
import { NavLink, useLocation, useNavigate } from 'react-router'
import { cx } from '../../shared/utils/cx.js'

const allItems = (navigation) => navigation.groups.flatMap((group) => group.items)

function isCurrent(pathname, item) {
  return item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)
}

export function SecondarySidebar({ navigation }) {
  return (
    <aside
      aria-label={`${navigation.title} navigation`}
      className="sticky top-(--header-height) hidden h-[calc(100vh-var(--header-height))] w-(--setup-sidebar-width) shrink-0 flex-col overflow-y-auto border-r border-line bg-surface px-3 py-[23px] md:flex"
    >
      <div className="mb-[18px] border-b border-line px-[11px] pb-[18px]">
        <h2 className="mb-[3px] text-[17px] font-bold tracking-tight text-ink">{navigation.title}</h2>
        <p className="text-xs text-ink-2">{navigation.description}</p>
      </div>
      {navigation.groups.map((group, index) => (
        <div key={group.label}>
          <p className={cx('mx-3 mb-2 text-[11px] font-semibold tracking-[0.8px] text-ink-2 uppercase', index > 0 && 'mt-5')}>{group.label}</p>
          <ul>
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      'mb-[3px] flex items-center gap-[11px] rounded-md px-3 py-[11px] text-[13px] font-medium transition-colors duration-150',
                      isActive ? 'bg-primary-soft font-semibold text-primary-hover' : 'text-ink-body hover:bg-hover',
                    )
                  }
                >
                  <item.icon aria-hidden="true" size={18} strokeWidth={1.75} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  )
}

export function SecondaryMobileNav({ navigation }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const items = allItems(navigation)
  const current = items.find((item) => isCurrent(pathname, item))?.to ?? ''

  return (
    <div className="border-b border-line bg-canvas px-3.5 py-2.5 md:hidden">
      <select
        aria-label={`Navigate ${navigation.title.toLowerCase()}`}
        value={current}
        onChange={(event) => navigate(event.target.value)}
        className="w-full rounded-[5px] border border-field bg-surface p-2 text-ink-body"
      >
        {current === '' && <option value="">Choose a page</option>}
        {navigation.groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.items.map((item) => (
              <option key={item.to} value={item.to}>
                {item.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  )
}
