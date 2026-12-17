/**
 * Purpose: Non-linear setup overview (V4.1): the tenant's setup progress, the four setup tasks
 * with links, and Finish setup. Progress and completion come only from the backend; when it
 * cannot report them the page says so and Finish setup stays disabled.
 */
import { BriefcaseBusiness, Check, IdCard, Layers, Network } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../../../auth/useSession.js'
import { isUnavailable } from '../../../shared/api/apiError.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { Card } from '../../../shared/ui/layout/Card.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { cx } from '../../../shared/utils/cx.js'
import { CORE_PATHS } from '../paths.js'
import { completeSetup, getSetupStatus } from './setup.api.js'

const TASKS = [
  { key: 'departments', title: 'Departments', description: 'Define your organization’s structure.', to: CORE_PATHS.departments, icon: Network },
  { key: 'designations', title: 'Designations', description: 'Create job titles for your organization.', to: CORE_PATHS.designations, icon: BriefcaseBusiness },
  { key: 'employee_fields', title: 'Employee fields', description: 'Customize employee profile information.', to: CORE_PATHS.employeeFields, icon: IdCard },
  { key: 'collection_fields', title: 'Collection fields', description: 'Configure repeating information such as education or experience.', to: CORE_PATHS.collectionFields, icon: Layers },
]

function SetupProgress({ query }) {
  if (query.loading && !query.data) return <LoadingSpinner label="Loading setup progress…" className="py-4" />
  if (query.error && isUnavailable(query.error)) {
    return <p className="mt-2 text-xs text-ink-2">Progress isn't tracked yet: the backend doesn't store setup progress. Every task below can still be opened.</p>
  }
  if (query.error) return <ErrorState error={query.error} onRetry={query.reload} className="py-4" />

  const { reviewedCount, completed } = query.data
  return (
    <>
      <div
        role="progressbar"
        aria-label="Setup progress"
        aria-valuemin={0}
        aria-valuemax={TASKS.length}
        aria-valuenow={reviewedCount}
        className="mt-[13px] mb-[9px] h-[7px] overflow-hidden rounded-full bg-surface-2"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${(reviewedCount / TASKS.length) * 100}%` }} />
      </div>
      <p className="text-xs text-ink-2">{completed ? 'Setup is complete. You can return to any configuration.' : 'You can review your progress and return to any configuration.'}</p>
    </>
  )
}

export function SetupOverviewPage() {
  const { tenant } = useSession()
  const toast = useToast()
  const query = useApiQuery((signal) => getSetupStatus(signal), [tenant?.id])
  const [finishing, setFinishing] = useState(false)
  const [finishError, setFinishError] = useState(null)

  const status = query.data
  const completed = status?.completed === true
  const firstOpen = status ? TASKS.find((task) => !status.reviewedAt[task.key])?.key : undefined

  let finishReason = null
  if (!status) finishReason = isUnavailable(query.error) ? "Finishing setup isn't available yet: the backend doesn't store setup completion." : 'Setup progress is still loading.'
  else if (completed) finishReason = 'All configurations reviewed.'
  else if (status.reviewedCount < TASKS.length) finishReason = `Review all ${TASKS.length} configurations to finish.`

  async function handleFinish() {
    setFinishing(true)
    setFinishError(null)
    try {
      await completeSetup()
      toast.show('Setup completed.')
      query.reload()
    } catch (error) {
      setFinishError(error?.message || "Setup couldn't be completed. Try again.")
    } finally {
      setFinishing(false)
    }
  }

  return (
    <div className="max-w-[1060px]">
      <PageHeader
        breadcrumbs={[{ label: 'Organization setup' }]}
        title={completed ? 'Your workspace is ready' : 'Welcome to your workspace'}
        description={
          completed
            ? 'Your organization setup is complete. You can return to any configuration below.'
            : `Let's configure ${tenant?.name || 'your organization'} before you start managing your employees.`
        }
      />

      <Card className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-ink">Setup progress</h2>
          {status && (
            <span className={cx('text-[13px]', status.reviewedCount === TASKS.length ? 'text-success-strong' : 'text-ink-2')}>
              {status.reviewedCount} of {TASKS.length} completed
            </span>
          )}
        </div>
        <SetupProgress query={query} />
      </Card>

      <ul>
        {TASKS.map((task) => {
          const reviewed = Boolean(status?.reviewedAt[task.key])
          return (
            <li key={task.key}>
              <Card className="mt-3 flex flex-wrap items-center gap-[15px] p-[17px] sm:flex-nowrap">
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-[7px]', reviewed ? 'bg-success-soft text-success-strong' : 'bg-surface-2 text-ink-body')}>
                  {reviewed ? <Check aria-hidden="true" size={21} /> : <task.icon aria-hidden="true" size={21} />}
                </span>
                <div className="min-w-0 flex-1 basis-[55%]">
                  <h3 className="text-sm font-bold text-ink">
                    {task.title}
                    {reviewed && <span className="sr-only"> (reviewed)</span>}
                  </h3>
                  <p className="text-[13px] text-ink-2">{task.description}</p>
                </div>
                <Link
                  to={task.to}
                  className={cx(
                    'inline-flex min-h-9 items-center justify-center rounded-md border px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors duration-150',
                    task.key === firstOpen ? 'border-primary bg-primary text-white hover:bg-primary-hover' : 'border-surface-2 bg-surface-2 text-ink-body hover:bg-line',
                  )}
                >
                  {status ? (reviewed ? 'Review' : 'Configure') : 'Open'}
                  <span className="sr-only"> {task.title.toLowerCase()}</span>
                </Link>
              </Card>
            </li>
          )
        })}
      </ul>

      <div className="mt-[26px] flex flex-wrap items-center justify-between gap-3 border-t border-line pt-[18px]">
        <span id="finish-setup-reason" className="text-xs text-ink-2">
          {finishError ? <span className="text-error-strong">{finishError}</span> : finishReason}
        </span>
        <Button variant="primary" onClick={handleFinish} loading={finishing} disabled={Boolean(finishReason)} aria-describedby="finish-setup-reason">
          {completed ? 'Setup completed' : 'Finish setup'}
        </Button>
      </div>
    </div>
  )
}
