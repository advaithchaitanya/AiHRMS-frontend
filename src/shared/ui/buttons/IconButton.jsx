/**
 * Purpose: Square icon-only button. Requires an accessible label, which is also shown as a tooltip.
 */
import { forwardRef } from 'react'
import { cx } from '../../utils/cx.js'

export const IconButton = forwardRef(function IconButton({ icon: Icon, label, size = 18, className, type = 'button', ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-[5px] p-[7px] text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-primary-hover disabled:cursor-not-allowed disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" size={size} strokeWidth={1.75} />
    </button>
  )
})
