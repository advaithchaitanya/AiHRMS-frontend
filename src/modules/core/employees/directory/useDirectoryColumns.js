/**
 * Purpose: The directory's columns: which ones are chosen, and the fields that can be one. The choice is
 * remembered in this browser, for each company, as field keys only (never labels or values).
 */
import { useEffect } from 'react'
import { STANDARD_FIELD_KEYS as K } from '../../../../shared/domain/employee/constants/standardEmployeeFields.js'
import { getTenantConfiguration } from '../../../../shared/domain/tenant-configuration/tenantConfiguration.api.js'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { useLocalStorage } from '../../../../shared/hooks/useLocalStorage.js'

/** Columns that every row has, shown until something else is chosen. The employee's name is always shown. */
export const DEFAULT_COLUMNS = Object.freeze([
  { id: K.department, label: 'Department' },
  { id: K.designation, label: 'Designation' },
  { id: 'employment_status', label: 'Status' },
])
const DEFAULT_IDS = DEFAULT_COLUMNS.map((column) => column.id)

// The other standard fields the API offers as columns, and every custom field except files (docs/API_CONTRACT.md §9).
const STANDARD_IDS = [K.officeEmail, K.primaryPhone, K.alternativePhone, K.dateOfBirth, K.gender, K.maritalStatus, K.manager]
export const isStandardField = (field) => field.defaultLabel !== null
const canBeColumn = (field) => (isStandardField(field) ? STANDARD_IDS.includes(field.id) : field.supported && field.type !== 'FILE_UPLOAD')

/**
 * @param {string} tenantId
 * @param {boolean} choosing  whether the choice is open, which needs the fields
 * @returns {{ chosen: string[], choose: (ids: string[]|null) => void, isDefault: boolean, available: object[]|null,
 *             extra: object[], waiting: boolean, error: Error|null, loading: boolean, reload: () => void }}
 *   choose(null): back to the default. available: null until loaded. extra: the chosen fields whose values have to be
 *   asked for; they are known once waiting is false.
 */
export function useDirectoryColumns(tenantId, choosing) {
  const [stored, setStored] = useLocalStorage(`hrms.ui.employeeColumns.${tenantId}`, null)
  const chosen = Array.isArray(stored) ? stored : DEFAULT_IDS
  const hasExtra = chosen.some((id) => !DEFAULT_IDS.includes(id))
  const needed = choosing || hasExtra
  const { data, error, loading, reload } = useApiQuery(async (signal) => (needed ? (await getTenantConfiguration(signal)).employeeFields.filter(canBeColumn) : null), ['directory-columns', tenantId, needed])

  // A field archived meanwhile is forgotten: its key can belong to another field later.
  useEffect(() => {
    if (!data || !Array.isArray(stored)) return
    const known = stored.filter((id) => DEFAULT_IDS.includes(id) || data.some((field) => field.id === id))
    if (known.length < stored.length) setStored(known)
  }, [data, stored, setStored])

  return {
    chosen,
    choose: setStored,
    isDefault: chosen.length === DEFAULT_IDS.length && !hasExtra,
    available: data ?? null,
    extra: (data ?? []).filter((field) => chosen.includes(field.id)),
    waiting: hasExtra && !data && !error,
    error: needed ? error : null,
    loading,
    reload,
  }
}
