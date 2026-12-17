/**
 * Purpose: Footer for each setup task page (V4.1 .foot): a link back to the overview and a "Mark as
 * reviewed" action that records the review on the server. A step is reviewed once, so afterwards the date
 * takes the button's place. Disabled, with the reason, while the backend cannot store setup progress.
 */
import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { formatDayMonthYear } from '../../../../shared/utils/formatDate.js'
import { CORE_PATHS } from '../../paths.js'
import { getSetupStatus, markTaskReviewed, SETUP_AVAILABLE } from '../setup.api.js'

export function SetupTaskFooter({ taskKey, note }) {
  const navigate = useNavigate()
  const toast = useToast()
  const status = useApiQuery((signal) => getSetupStatus(signal), ['setup-status'])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function handleReview() {
    setSaving(true)
    setError(null)
    try {
      await markTaskReviewed(taskKey)
      toast.show('Marked as reviewed.')
      navigate(CORE_PATHS.setup)
    } catch (err) {
      setError(err?.message || "This step couldn't be marked as reviewed. Try again.")
      setSaving(false)
    }
  }

  const reason = SETUP_AVAILABLE ? null : "Review progress can't be saved yet: the backend doesn't store setup progress."
  const reviewedAt = status.data?.reviewedAt[taskKey]

  let action = null // nothing until it is known
  if (reviewedAt) {
    action = (
      <p className="flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-success-strong">
        <Check aria-hidden="true" size={16} />
        Reviewed on {formatDayMonthYear(reviewedAt)}
      </p>
    )
  } else if (status.error && !reason) {
    action = (
      <p role="alert" className="flex min-h-10 items-center text-[13px] text-ink-2">
        <span>
          Couldn&apos;t check whether this step is reviewed.{' '}
          <button type="button" className="font-semibold text-primary hover:underline" onClick={status.reload}>
            Try again
          </button>
        </span>
      </p>
    )
  } else if (status.data || reason) {
    action = (
      <Button variant="primary" trailingIcon={ArrowRight} loading={saving} disabled={Boolean(reason)} onClick={handleReview} aria-describedby={`${taskKey}-review-note`}>
        Mark as reviewed
      </Button>
    )
  }

  return (
    <div className="mt-[26px] border-t border-line pt-[18px]">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
        <Link to={CORE_PATHS.setup} className="text-[13px] font-semibold text-ink-2 hover:text-primary-hover">
          Back to overview
        </Link>
        {action}
      </div>
      <p id={`${taskKey}-review-note`} className="mt-2 text-right text-xs text-ink-2">
        {error ? <span className="text-error-strong">{error}</span> : (reason ?? note)}
      </p>
    </div>
  )
}
