/**
 * Purpose: Formats ISO timestamps in the viewer's own language and time zone, e.g. "4 Mar 2026" or
 * "4 Mar 2026, 14:05". Returns an empty string for a missing or unreadable value.
 */
function format(iso, options) {
  const date = iso ? new Date(iso) : null
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString(undefined, options) : ''
}

export const formatDate = (iso) => format(iso, { dateStyle: 'medium' })
export const formatDateTime = (iso) => format(iso, { dateStyle: 'medium', timeStyle: 'short' })
