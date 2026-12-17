/**
 * Purpose: Small inline label (V4.1 .pill), e.g. a field type or a multi-select value.
 */
import { cx } from '../../utils/cx.js'

const TONES = {
  neutral: 'bg-surface-2 text-ink-body',
  primary: 'bg-selected text-primary-hover',
  success: 'bg-success-soft text-success-strong',
  warning: 'bg-warning-soft text-warning-strong',
}

export function Tag({ tone = 'neutral', className, children }) {
  return (
    <span className={cx('inline-block max-w-full rounded px-2 py-[3px] text-xs [overflow-wrap:anywhere]', TONES[tone], className)}>
      {children}
    </span>
  )
}
