/**
 * Purpose: Signed-in portal frame (V4.1 .portal): primary sidebar, top header, the contextual
 * secondary sidebar when the current area has one (Setup), and the routed page.
 */
import { Outlet, useLocation } from 'react-router'
import { useLocalStorage } from '../../shared/hooks/useLocalStorage.js'
import { cx } from '../../shared/utils/cx.js'
import { PrimarySidebar } from '../navigation/PrimarySidebar.jsx'
import { SecondaryMobileNav, SecondarySidebar } from '../navigation/SecondarySidebar.jsx'
import { TopHeader } from '../navigation/TopHeader.jsx'
import { resolveNavigation } from '../navigation/navigation.config.js'

// UI preference only; no tenant or personal data is stored.
const COLLAPSE_KEY = 'hrms.ui.primarySidebarCollapsed'

export function TenantAdminLayout() {
  const { pathname } = useLocation()
  const { active, secondary } = resolveNavigation(pathname)
  const [collapsed, setCollapsed] = useLocalStorage(COLLAPSE_KEY, false)

  return (
    <div className="flex min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-primary"
      >
        Skip to content
      </a>
      <PrimarySidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      <div className="min-w-0 flex-1">
        <TopHeader context={active?.context ?? 'Admin portal'} />
        {secondary && <SecondaryMobileNav navigation={secondary} />}
        <div className="flex">
          {secondary && <SecondarySidebar navigation={secondary} />}
          <main
            id="main-content"
            tabIndex={-1}
            className={cx(
              'w-full min-w-0 max-w-[1400px] px-3 pt-[18px] pb-[30px] outline-none sm:px-[22px] sm:pt-[25px] sm:pb-10 lg:px-9 lg:pt-[30px] lg:pb-14',
              !secondary && 'mx-auto',
            )}
          >
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
