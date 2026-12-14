/**
 * Purpose: White bordered surface (V4.1 .card) used for grouped content such as setup tasks.
 */
import { cx } from '../../utils/cx.js'

export function Card({ as: Tag = 'div', padded = true, className, children, ...props }) {
  return (
    <Tag className={cx('rounded-lg border border-line bg-surface', padded && 'p-[19px]', className)} {...props}>
      {children}
    </Tag>
  )
}
