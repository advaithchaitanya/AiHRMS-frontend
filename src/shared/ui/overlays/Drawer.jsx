/**
 * Purpose: Right-hand form drawer (V4.1 drawer) with header, scrollable body, error line and
 * Cancel/Save footer. Closing a dirty drawer (Cancel, ×, Escape, backdrop) asks for confirmation,
 * and a pending save blocks closing. `submitDisabled` keeps Save off; the caller shows the reason.
 */
import { X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '../buttons/Button.jsx'
import { IconButton } from '../buttons/IconButton.jsx'
import { DiscardChangesDialog } from './ConfirmDialog.jsx'
import { useDialogFocus } from './useDialogFocus.js'

/**
 * @param {{ title: string, description?: string, onClose: () => void, onSubmit: (e: Event) => void,
 *           submitLabel?: string, submitVariant?: 'primary'|'danger', submitting?: boolean, submitDisabled?: boolean, dirty?: boolean, error?: import('react').ReactNode,
 *           children: import('react').ReactNode }} props
 */
export function Drawer({ title, description, onClose, onSubmit, submitLabel = 'Save changes', submitVariant = 'primary', submitting = false, submitDisabled = false, dirty = false, error, children }) {
  const ref = useRef(null)
  const titleId = useId()
  const [confirming, setConfirming] = useState(false)

  const requestClose = () => {
    if (submitting) return
    if (dirty) setConfirming(true)
    else onClose()
  }
  const onKeyDown = useDialogFocus(ref, requestClose)

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex animate-fade-in justify-end bg-ink/30"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose()
      }}
    >
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="flex h-full w-full max-w-[460px] animate-slide-in flex-col bg-surface shadow-drawer"
      >
        <header className="flex items-start justify-between gap-2.5 border-b border-line p-[23px]">
          <div className="min-w-0">
            <h2 id={titleId} className="mb-1 text-[21px] font-bold tracking-tight text-ink [overflow-wrap:anywhere]">
              {title}
            </h2>
            {description && <p className="text-[13px] text-ink-2">{description}</p>}
          </div>
          <IconButton icon={X} label="Close" onClick={requestClose} />
        </header>
        <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-auto p-[23px]">{children}</div>
          {error && (
            <p role="alert" className="px-[23px] pb-2.5 text-[13px] text-error-strong">
              {error}
            </p>
          )}
          <footer className="flex justify-end gap-2.5 border-t border-line bg-surface px-[23px] py-[17px]">
            <Button onClick={requestClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant={submitVariant} loading={submitting} disabled={submitDisabled}>
              {submitLabel}
            </Button>
          </footer>
        </form>
      </section>
      {confirming && (
        <DiscardChangesDialog
          onKeepEditing={() => setConfirming(false)}
          onDiscard={() => {
            setConfirming(false)
            onClose()
          }}
        />
      )}
    </div>,
    document.body,
  )
}
