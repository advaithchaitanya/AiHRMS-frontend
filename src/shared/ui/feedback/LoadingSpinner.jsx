/**
 * Purpose: Inline loading indicator with an accessible status label.
 */
import { LoaderCircle } from 'lucide-react'
import { cx } from '../../utils/cx.js'

export function LoadingSpinner({ label = 'Loading…', className }) {
  return (
    <div role="status" className={cx('flex items-center justify-center gap-2 py-10 text-[13px] text-ink-2', className)}>
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-primary" />
      <span>{label}</span>
    </div>
  )
}
