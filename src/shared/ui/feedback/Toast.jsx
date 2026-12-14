/**
 * Purpose: The dark bottom-right status message (V4.1 .toast). Rendered by ToastProvider; only
 * used to confirm outcomes the server has actually reported.
 */
import { CircleAlert, CircleCheck } from 'lucide-react'

export function Toast({ message, tone = 'success' }) {
  const Icon = tone === 'error' ? CircleAlert : CircleCheck
  return (
    <div className="fixed right-6 bottom-[22px] z-50 flex max-w-[calc(100%-48px)] animate-appear items-center gap-2 rounded-[7px] bg-ink px-[18px] py-[13px] text-[13px] text-white shadow-toast">
      <Icon aria-hidden="true" size={16} className={tone === 'error' ? 'text-error-soft' : 'text-success-soft'} />
      <span className="[overflow-wrap:anywhere]">{message}</span>
    </div>
  )
}
