/**
 * Purpose: The one way dates are written, in the viewer's time zone: "04-Mar-2026", or with the time in
 * the viewer's own style, "04-Mar-2026, 14:05". An empty string for a missing or unreadable value.
 */
function parse(value) {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

/** @param {string|Date} value  an ISO timestamp or a date */
export function formatDate(value) {
  const date = parse(value)
  return date ? `${String(date.getDate()).padStart(2, '0')}-${date.toLocaleString('en-US', { month: 'short' })}-${date.getFullYear()}` : ''
}

/** @param {string|Date} value */
export function formatDateTime(value) {
  const date = parse(value)
  return date ? `${formatDate(date)}, ${date.toLocaleTimeString(undefined, { timeStyle: 'short' })}` : ''
}
