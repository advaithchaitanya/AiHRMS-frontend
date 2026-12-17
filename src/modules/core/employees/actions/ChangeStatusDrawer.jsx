/**
 * Purpose: Changes an employee's employment status. Asks the server first what stops the change (people
 * who report to them, departments they head, an archived department or designation) and what it ends.
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { useApiQuery } from '../../../../shared/hooks/useApiQuery.js'
import { ErrorState } from '../../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../../shared/ui/feedback/LoadingSpinner.jsx'
import { Select } from '../../../../shared/ui/inputs/Select.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'
import { CORE_PATHS, employeeProfilePath } from '../../paths.js'
import { EMPLOYMENT_STATUSES, statusLabel } from '../components/employmentStatus.js'
import { changeEmployeeStatus, previewStatusChange } from '../employees.api.js'

const count = (total, noun) => `${total} ${noun}${total === 1 ? '' : 's'}`

/** A list of links that leave the drawer. */
function LinkList({ title, hint, total, links, onNavigate }) {
  return (
    <>
      <h3 className="mt-3 font-bold text-ink">{title}</h3>
      <p className="mt-0.5 text-ink-2">{hint}</p>
      <ul className="mt-1.5 max-h-48 space-y-1 overflow-auto">
        {links.map((link) => (
          <li key={link.id} className="[overflow-wrap:anywhere]">
            <Link to={link.to} onClick={onNavigate} className="font-medium text-primary hover:underline">
              {link.text}
            </Link>
          </li>
        ))}
        {total > links.length && <li className="text-ink-2">and {total - links.length} more</li>}
      </ul>
    </>
  )
}

function Blocker({ blocker, onNavigate }) {
  const { code, message, details = {} } = blocker
  if (code === 'REASSIGNMENT_REQUIRED') {
    const { directReports, headedDepartments } = details
    return (
      <>
        {directReports.total > 0 && (
          <LinkList
            title={`${count(directReports.total, 'active employee')} ${directReports.total === 1 ? 'reports' : 'report'} to them`}
            hint="Edit each one and choose another manager."
            total={directReports.total}
            links={directReports.items.map((item) => ({ id: item.id, text: `${item.name} · ${item.code}`, to: employeeProfilePath(item.id) }))}
            onNavigate={onNavigate}
          />
        )}
        {headedDepartments.total > 0 && (
          <LinkList
            title={`They head ${count(headedDepartments.total, 'department')}`}
            hint="Edit each department and choose another head."
            total={headedDepartments.total}
            links={headedDepartments.items.map((item) => ({ id: item.id, text: item.name, to: CORE_PATHS.departments }))}
            onNavigate={onNavigate}
          />
        )}
      </>
    )
  }
  if (code === 'ARCHIVED_REFERENCE') {
    const names = [details.department, details.designation].filter(Boolean).map((item) => item.name)
    return <p className="mt-2">{`${names.join(' and ')} ${names.length === 1 ? 'is' : 'are'} archived. Edit the employee and choose another, or restore ${names.length === 1 ? 'it' : 'them'} in Setup.`}</p>
  }
  return <p className="mt-2">{message}.</p>
}

function effectsOf({ status, sessions, apiTokens }, previous) {
  if (status === 'ACTIVE') return ['They can sign in again with their last password, and be chosen as a manager or department head.', 'API tokens that were revoked stay revoked.']
  return [
    ...(previous === 'ACTIVE' ? ["They can't sign in any more, or be chosen as a manager or department head."] : []),
    ...(sessions > 0 ? [`They are signed out everywhere (${count(sessions, 'session')}).`] : []),
    ...(apiTokens > 0 ? [`${count(apiTokens, 'API token')} will be revoked for good.`] : []),
    'Their profile and records are kept.',
  ]
}

/** @param {{ profile: object, onClose: () => void, onChanged: (status: string) => void }} props */
export function ChangeStatusDrawer({ profile, onClose, onChanged }) {
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const preview = useApiQuery((signal) => (status ? previewStatusChange(profile.id, status, signal) : Promise.resolve(null)), ['status-preview', profile.id, status])

  const checked = preview.data?.status === status && !preview.loading && !preview.error ? preview.data : null
  const ready = Boolean(checked) && checked.blockers.length === 0

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting || !ready) return
    setSubmitting(true)
    setFormError(null)
    try {
      await changeEmployeeStatus(profile.id, status)
      onChanged(status)
    } catch (error) {
      setFormError(error?.message || "The status couldn't be changed. Try again.")
      setSubmitting(false)
      preview.reload()
    }
  }

  let body = null
  if (status && preview.error) body = <ErrorState error={preview.error} onRetry={preview.reload} />
  else if (status && !checked) body = <LoadingSpinner label="Checking what it affects…" />
  else if (checked && !ready)
    body = (
      <section role="alert" className="rounded-lg border border-warning-soft bg-warning-soft/40 p-4 text-[13px] text-ink-body">
        <p className="font-bold text-warning-strong">This can&apos;t be done yet</p>
        {checked.blockers.map((blocker) => (
          <Blocker key={blocker.code} blocker={blocker} onNavigate={onClose} />
        ))}
      </section>
    )
  else if (checked)
    body = (
      <section aria-label="What will happen" aria-live="polite" className="rounded-lg bg-canvas p-4 text-[13px] text-ink-body">
        <h3 className="mb-1.5 font-bold text-ink">What will happen</h3>
        <ul className="list-disc space-y-1 pl-4">
          {effectsOf(checked, profile.employmentStatus).map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </section>
    )

  return (
    <Drawer
      title="Change status"
      description={`${formatPersonName(profile)} is ${statusLabel(profile.employmentStatus).toLowerCase()} now.`}
      submitLabel={status ? `Set to ${statusLabel(status).toLowerCase()}` : 'Change status'}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitDisabled={!ready}
      error={formError}
    >
      <Select
        label="New status"
        required
        emptyLabel="Choose a status"
        options={Object.entries(EMPLOYMENT_STATUSES)
          .filter(([value]) => value !== profile.employmentStatus)
          .map(([value, { label }]) => ({ value, label }))}
        value={status}
        onChange={(event) => {
          setStatus(event.target.value)
          setFormError(null)
        }}
        disabled={submitting}
        data-autofocus
      />
      {body}
    </Drawer>
  )
}
