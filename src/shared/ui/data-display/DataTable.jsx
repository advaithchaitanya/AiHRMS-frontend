/**
 * Purpose: Semantic, horizontally scrollable table (V4.1 .tablebox) driven by column definitions.
 * Renders a caption for screen readers and a full-width message row when there are no rows.
 * `relative` keeps the visually hidden text inside the scroll area, so it cannot widen the page.
 */
import { cx } from '../../utils/cx.js'

/**
 * @param {{ caption: string, columns: { key: string, header: string, render: (row: any) => import('react').ReactNode,
 *           className?: string, headerClassName?: string }[], rows: any[], getRowKey: (row: any) => string,
 *           empty?: import('react').ReactNode, busy?: boolean }} props
 */
export function DataTable({ caption, columns, rows, getRowKey, empty, busy = false }) {
  return (
    <div className="relative overflow-auto rounded-[7px] border border-line bg-surface" aria-busy={busy || undefined}>
      <table className="w-full border-collapse text-left text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={cx('bg-canvas px-[15px] py-3 font-semibold whitespace-nowrap text-ink-body', column.headerClassName)}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={cx(busy && 'opacity-60 transition-opacity')}>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="border-t border-line">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={getRowKey(row)} className="hover:[&>td]:bg-surface-hover">
                {columns.map((column) => (
                  <td key={column.key} className={cx('border-t border-line px-[15px] py-[13px] align-middle text-ink-body', column.className)}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
