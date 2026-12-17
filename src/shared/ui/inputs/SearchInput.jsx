/**
 * Purpose: Search box with a leading icon and a clear button, used by list toolbars. The visible
 * placeholder doubles as the accessible label. The text stops at the longest search the backend takes.
 */
import { Search, X } from 'lucide-react'
import { cx } from '../../utils/cx.js'

/** Longest search text the backend takes. */
export const SEARCH_MAX = 100

export function SearchInput({ value, onChange, label, className, disabled, ...props }) {
  return (
    <div
      className={cx(
        'flex min-w-0 items-center gap-2 rounded-md border border-field bg-surface px-[11px] text-ink-3 transition-colors duration-150 focus-within:border-focus focus-within:ring-3 focus-within:ring-primary-soft',
        disabled && 'bg-surface-2',
        className,
      )}
    >
      <Search aria-hidden="true" size={17} strokeWidth={1.75} />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={label}
        disabled={disabled}
        maxLength={SEARCH_MAX}
        className="w-full min-w-0 bg-transparent py-2.5 text-ink-body outline-none [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {value && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="rounded p-1 text-ink-2 hover:bg-surface-2 hover:text-primary-hover"
        >
          <X aria-hidden="true" size={15} />
        </button>
      )}
    </div>
  )
}
