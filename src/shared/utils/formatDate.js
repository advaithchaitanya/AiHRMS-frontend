/**
 * Purpose: Formats an ISO timestamp as a date in the viewer's own language and time zone, e.g. "4 Mar 2026".
 * Returns an empty string for a missing or unreadable value.
 */
export function formatDate(iso) {
  const date = iso ? new Date(iso) : null
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(undefined, { dateStyle: 'medium' }) : ''
}
