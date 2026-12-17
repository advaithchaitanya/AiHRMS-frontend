/**
 * Purpose: Fields with their values in a responsive 1/2/3-column grid; file fields span the full width.
 */
import { FieldValueRenderer } from '../../../../shared/domain/fields/components/FieldValueRenderer.jsx'
import { cx } from '../../../../shared/utils/cx.js'
import { employeeProfilePath } from '../../paths.js'

/** @param {{ fields: object[], valueOf: (field: object) => unknown, filePath: (field: object, file: object) => string }} props */
export function FieldGrid({ fields, valueOf, filePath }) {
  return (
    <div className="@container">
      <dl className="grid gap-x-6 gap-y-4 @lg:grid-cols-2 @3xl:grid-cols-3">
        {fields.map((field) => (
          <div key={field.id} className={cx('min-w-0', field.type === 'FILE_UPLOAD' && 'col-span-full')}>
            <dt className="mb-1 text-xs font-medium text-ink-2 [overflow-wrap:anywhere]">{field.label}</dt>
            <dd className="text-sm font-medium text-ink">
              <FieldValueRenderer field={field} value={valueOf(field)} employeeLink={employeeProfilePath} filePath={filePath} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
