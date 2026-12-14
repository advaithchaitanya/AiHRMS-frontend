/**
 * Purpose: 64px sticky top header (V4.1 workspace header): the current area, the tenant's real
 * name and the account menu.
 */
import { useSession } from '../../auth/useSession.js'
import { AccountMenu } from './AccountMenu.jsx'

/** @param {{ context: string }} props */
export function TopHeader({ context }) {
  const { tenant } = useSession()

  return (
    <header className="sticky top-0 z-20 flex h-(--header-height) items-center gap-2 border-b border-line bg-surface px-3 shadow-header sm:gap-3.5 sm:px-6">
      <span className="shrink-0 text-[13px] font-semibold text-ink-body sm:text-sm">{context}</span>
      {tenant?.name && (
        <>
          <span aria-hidden="true" className="hidden h-[26px] w-px bg-line sm:block" />
          <span className="hidden min-w-0 truncate font-medium text-ink-body sm:block" title={tenant.name}>
            {tenant.name}
          </span>
        </>
      )}
      <span className="flex-1" />
      <AccountMenu />
    </header>
  )
}
