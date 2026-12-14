/**
 * Purpose: Shared modal behaviour for Drawer and Modal: moves focus into the dialog, keeps Tab
 * inside it, closes on Escape, locks page scroll and restores focus to the opener on close.
 */
import { useEffect, useRef } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

let scrollLocks = 0

/**
 * @param {import('react').RefObject<HTMLElement>} ref  the dialog element
 * @param {() => void} onEscape
 * @returns {(event: import('react').KeyboardEvent) => void}  attach as the dialog's onKeyDown
 */
export function useDialogFocus(ref, onEscape) {
  const onEscapeRef = useRef(onEscape)
  onEscapeRef.current = onEscape

  useEffect(() => {
    const opener = document.activeElement
    const node = ref.current
    const target = node?.querySelector('[data-autofocus]') || node?.querySelector(FOCUSABLE) || node
    target?.focus()

    scrollLocks += 1
    document.body.style.overflow = 'hidden'

    return () => {
      scrollLocks -= 1
      if (scrollLocks === 0) document.body.style.overflow = ''
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [ref])

  return (event) => {
    if (event.key === 'Escape') {
      // Stop here so an outer dialog (e.g. the drawer under a confirmation) does not also close.
      event.stopPropagation()
      onEscapeRef.current?.()
      return
    }
    if (event.key !== 'Tab') return
    const items = [...(ref.current?.querySelectorAll(FOCUSABLE) ?? [])].filter((el) => el.offsetParent !== null)
    if (items.length === 0) {
      event.preventDefault()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
}
