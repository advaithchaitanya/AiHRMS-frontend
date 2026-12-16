/**
 * Purpose: Display names and tones of the employment statuses (schema metadata, not tenant data).
 */
export const EMPLOYMENT_STATUSES = Object.freeze({
  ACTIVE: { label: 'Active', tone: 'success' },
  INACTIVE: { label: 'Inactive', tone: 'warning' },
  EXITED: { label: 'Exited', tone: 'neutral' },
})

export const statusLabel = (status) => EMPLOYMENT_STATUSES[status]?.label ?? status
