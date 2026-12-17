/**
 * Purpose: Explains why data could not be shown. Distinguishes an endpoint the backend does not
 * provide yet (no retry, points to the API contract) from network, permission, missing and server
 * errors (with retry).
 */
import { CircleAlert, PlugZap } from 'lucide-react'
import { isUnavailable } from '../../api/apiError.js'
import { Button } from '../buttons/Button.jsx'
import { cx } from '../../utils/cx.js'

function describe(error) {
  if (error?.status === 401) return { title: 'Your session has ended', text: 'Sign in again to continue.' }
  if (error?.status === 403) return { title: "You don't have access", text: "Your account isn't allowed to view this information." }
  if (error?.status === 404) return { title: 'Not found', text: "This item doesn't exist or is no longer available." }
  return { title: "Couldn't load this information", text: error?.message || 'Something went wrong. Try again.' }
}

/** @param {{ error: unknown, onRetry?: () => void, className?: string }} props */
export function ErrorState({ error, onRetry, className }) {
  if (isUnavailable(error)) {
    return (
      <div role="status" className={cx('flex flex-col items-center gap-2.5 px-4 py-12 text-center', className)}>
        <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-ink-2">
          <PlugZap aria-hidden="true" size={22} />
        </span>
        <h2 className="text-[15px] font-semibold text-ink">Not connected yet</h2>
        <p className="max-w-md text-[13px] text-ink-2">{error.message}</p>
        <p className="max-w-md text-xs text-ink-2">Nothing is shown until real data is available. The required endpoint is described in docs/API_CONTRACT.md.</p>
      </div>
    )
  }

  const { title, text } = describe(error)
  return (
    <div role="alert" className={cx('flex flex-col items-center gap-2.5 px-4 py-12 text-center', className)}>
      <span className="grid size-12 place-items-center rounded-full bg-error-soft text-error-strong">
        <CircleAlert aria-hidden="true" size={22} />
      </span>
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      <p className="max-w-md text-[13px] text-ink-2">{text}</p>
      {error?.status >= 500 && error.requestId && <p className="text-xs text-ink-2 [overflow-wrap:anywhere]">Reference: {error.requestId}</p>}
      {onRetry && error?.status !== 403 && error?.status !== 404 && (
        <Button className="mt-1.5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
