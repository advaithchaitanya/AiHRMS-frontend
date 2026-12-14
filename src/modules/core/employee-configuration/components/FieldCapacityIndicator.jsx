/**
 * Purpose: One-line summary of the storage slots used per field type, as reported by the backend
 * (e.g. "Text 1/3 · File upload 0/2"). Shows nothing when the backend reports no capacity.
 */
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'

/** @param {{ capacity: { type: string, used: number, total: number }[] }} props */
export function FieldCapacityIndicator({ capacity }) {
  if (!capacity?.length) return null
  return (
    <p className="mt-2.5 text-xs text-ink-2">
      Storage slots used: {capacity.map((slot) => `${fieldTypeLabel(slot.type)} ${slot.used}/${slot.total}`).join(' · ')}
    </p>
  )
}
