/**
 * Purpose: Builds the shell navigation: Home first, then each registered module's primary entries,
 * plus a lookup that finds the active primary entry (and its secondary sidebar) for a URL.
 */
import { House } from 'lucide-react'
import { APP_PATHS } from '../config/appPaths.js'
import { MODULES } from '../config/moduleRegistry.js'

export const PRIMARY_NAVIGATION = Object.freeze([
  { id: 'home', label: 'Home', to: APP_PATHS.home, icon: House, context: 'Admin portal' },
  ...MODULES.flatMap((module) => module.navigation.primary),
])

const SECONDARY_NAVIGATION = Object.assign({}, ...MODULES.map((module) => module.navigation.secondary ?? {}))

const isWithin = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`)

/** @param {string} pathname */
export function resolveNavigation(pathname) {
  const active = PRIMARY_NAVIGATION.find((entry) => isWithin(pathname, entry.to)) ?? null
  return {
    active,
    secondary: active?.hasSecondary ? (SECONDARY_NAVIGATION[active.id] ?? null) : null,
  }
}
