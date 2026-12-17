/**
 * Purpose: Formats ISO timestamps in the viewer's own language and time zone, e.g. "4 Mar 2026" or
 * "4 Mar 2026, 14:05". Returns an empty string for a missing or unreadable value.
 */
function format(iso, options) {
  const date = iso ? new Date(iso) : null
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString(undefined, options) : ''
}

export const formatDate = (iso) => format(iso, { dateStyle: 'medium' })
/** Local day as DD-MMM-YYYY, e.g. "04-Mar-2026". */
export function formatDayMonthYear(iso) {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return ''
  return `${String(date.getDate()).padStart(2, '0')}-${date.toLocaleString('en-US', { month: 'short' })}-${date.getFullYear()}`
}
export const formatDateTime = (iso) => format(iso, { dateStyle: 'medium', timeStyle: 'short' })
