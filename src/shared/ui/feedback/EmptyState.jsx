/**
 * Purpose: Genuine empty result (V4.1 .dir-empty): an icon, a title, a short explanation and an
 * optional action. Not for loading, errors or unavailable endpoints.
 */
import { cx } from '../../utils/cx.js'

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cx('flex flex-col items-center gap-2.5 px-4 py-12 text-center', className)}>
      {Icon && (
        <span className="grid size-12 place-items-center rounded-full bg-selected text-primary">
          <Icon aria-hidden="true" size={22} />
        </span>
      )}
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      {description && <p className="max-w-md text-[13px] text-ink-2">{description}</p>}
      {action && <div className="mt-1.5">{action}</div>}
    </div>
  )
}
