/**
 * Purpose: Centered modal dialog (V4.1 center-modal) rendered in a portal, with focus trap,
 * Escape to close and an optional backdrop click to close.
 */
import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../../utils/cx.js'
import { useDialogFocus } from './useDialogFocus.js'

export function Modal({ title, description, onClose, closeOnBackdrop = true, role = 'dialog', className, children }) {
  const ref = useRef(null)
  const titleId = useId()
  const descriptionId = useId()
  const onKeyDown = useDialogFocus(ref, onClose)

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex animate-fade-in bg-ink/30 p-4"
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose?.()
      }}
    >
      <section
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cx('m-auto w-full max-w-[430px] animate-appear rounded-[10px] bg-surface p-[25px] shadow-overlay', className)}
      >
        <h2 id={titleId} className="text-lg font-bold tracking-tight text-ink">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="mt-1.5 text-[13px] text-ink-2">
            {description}
          </p>
        )}
        {children}
      </section>
    </div>,
    document.body,
  )
}
