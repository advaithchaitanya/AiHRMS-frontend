/**
 * Purpose: Small group of buttons that switches how one page shows its content, e.g. Table or Tree.
 */
import { cx } from '../../utils/cx.js'

/**
 * @param {{ label: string, views: { value: string, label: string, icon: import('react').ComponentType }[],
 *           value: string, onChange: (value: string) => void }} props  label names the group for screen readers
 */
export function ViewSwitch({ label, views, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg border border-line bg-canvas p-[3px]">
      {views.map(({ value: view, label: text, icon: Icon }) => (
        <button
          key={view}
          type="button"
          aria-pressed={value === view}
          onClick={() => onChange(view)}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors duration-150',
            value === view ? 'bg-surface text-primary-hover shadow-sm' : 'text-ink-2 hover:text-ink',
          )}
        >
          <Icon aria-hidden="true" size={15} />
          {text}
        </button>
      ))}
    </div>
  )
}
