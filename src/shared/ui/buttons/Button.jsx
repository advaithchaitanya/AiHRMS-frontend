/**
 * Purpose: Shared button with the V4.1 variants (primary, secondary, soft, selected, text, link,
 * danger) and sizes,
 * a pending state that blocks repeat clicks, and optional leading/trailing icons.
 */
import { LoaderCircle } from 'lucide-react'
import { forwardRef } from 'react'
import { cx } from '../../utils/cx.js'

const VARIANTS = {
  primary: 'border-primary bg-primary text-white hover:border-primary-hover hover:bg-primary-hover active:bg-primary-pressed',
  secondary: 'border-field bg-surface text-ink-body hover:bg-canvas',
  soft: 'border-surface-2 bg-surface-2 text-ink-body hover:bg-line',
  selected: 'border-selected-border bg-selected text-primary-hover',
  text: 'border-transparent bg-transparent text-ink-2 hover:text-primary-hover',
  link: 'border-transparent bg-transparent px-0 text-primary hover:underline',
  danger: 'border-error bg-error text-white hover:border-error-strong hover:bg-error-strong',
}

const SIZES = {
  md: 'min-h-9 gap-[7px] px-3.5 py-2 text-[13px]',
  sm: 'min-h-7 gap-1.5 px-2.5 py-1.5 text-xs',
}

export const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', type = 'button', loading = false, icon: Icon, trailingIcon: TrailingIcon, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md border font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : Icon && <Icon aria-hidden="true" className="size-4" />}
      {children}
      {TrailingIcon && <TrailingIcon aria-hidden="true" className="size-4" />}
    </button>
  )
})
