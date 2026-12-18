/**
 * Purpose: Organization details page: the company's name, code, status and creation date, and the "Allow AI
 * changes" switch. The name can be edited; the new one also appears in the header. Turning AI changes on asks
 * first. Shows genuine loading, error and not-connected states.
 */
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { useSession } from '../../../auth/useSession.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { Tag } from '../../../shared/ui/data-display/Tag.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { Card } from '../../../shared/ui/layout/Card.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { ConfirmDialog } from '../../../shared/ui/overlays/ConfirmDialog.jsx'
import { formatDate } from '../../../shared/utils/formatDate.js'
import { CORE_PATHS } from '../paths.js'
import { EditOrganizationDrawer } from './EditOrganizationDrawer.jsx'
import { getOrganization, setAiChangesAllowed } from './organization.api.js'

function Detail({ label, children }) {
  return (
    <div className="border-t border-line-soft py-3.5 first:border-t-0 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-[13px] text-ink-2">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-ink [overflow-wrap:anywhere] sm:mt-0">{children}</dd>
    </div>
  )
}

/** The switch itself; the page saves at once, asking first only when turning it on. */
function AiChangesSwitch({ checked, busy, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label="Allow AI changes"
      disabled={busy}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${checked ? 'bg-primary' : 'bg-line'}`}
    >
      <span className={`inline-block size-5 rounded-full bg-surface shadow transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
    </button>
  )
}

export function OrganizationPage() {
  const { tenant, refresh } = useSession()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [askingAi, setAskingAi] = useState(false)
  const [savingAi, setSavingAi] = useState(false)
  const [aiError, setAiError] = useState(null)
  const query = useApiQuery((signal) => getOrganization(signal), ['organization', tenant?.id])

  async function saveAi(allowed) {
    setSavingAi(true)
    setAiError(null)
    try {
      await setAiChangesAllowed({ revision: query.data.revision, allowed })
      setAskingAi(false)
      query.reload()
      toast.show(allowed ? 'AI changes allowed.' : 'AI changes turned off.')
    } catch (error) {
      if (allowed) setAiError(error.message || "The setting couldn't be saved. Try again.")
      else toast.show(error.message || "The setting couldn't be saved. Try again.", 'error')
      if (error?.status === 409) query.reload()
    } finally {
      setSavingAi(false)
    }
  }

  function finishEditing(message) {
    setEditing(false)
    query.reload()
    refresh() // the name in the header and on Home
    if (message) toast.show(message)
  }

  let body
  if (query.error) body = <ErrorState error={query.error} onRetry={query.reload} />
  else if (!query.data) body = <LoadingSpinner label="Loading organization details…" />
  else
    body = (
      <Card className="mt-6 max-w-[760px]">
        <dl>
          <Detail label="Name">{query.data.name}</Detail>
          <Detail label="Company code">{query.data.code}</Detail>
          <Detail label="Status">
            <Tag tone={query.data.active ? 'success' : 'warning'}>{query.data.active ? 'Active' : 'Suspended'}</Tag>
          </Detail>
          <Detail label="Created">{formatDate(query.data.createdAt)}</Detail>
          <Detail label="Allow AI changes">
            <div className="flex items-start gap-3">
              <AiChangesSwitch checked={query.data.aiChangesAllowed} busy={savingAi || query.loading} onToggle={() => (query.data.aiChangesAllowed ? saveAi(false) : setAskingAi(true))} />
              <span className="text-[13px] font-normal text-ink-2">
                {query.data.aiChangesAllowed ? 'On. ' : 'Off. '}
                AI clients can change data only while this is on, and only with a token that allows the change. Turning it off stops every token at once.
              </span>
            </div>
          </Detail>
        </dl>
      </Card>
    )

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Organization details' }]}
        title="Organization details"
        description="Your company's details. You can change the name and whether AI clients may make changes."
        actions={
          <Button icon={Pencil} onClick={() => setEditing(true)} disabled={!query.data || query.loading}>
            Edit name
          </Button>
        }
      />
      {body}
      {askingAi && (
        <ConfirmDialog
          title="Allow AI changes?"
          description="AI clients will be able to change your organization's data, using tokens created with change permissions. They show a preview and must ask before each change; every change is recorded in the audit log."
          confirmLabel="Allow AI changes"
          loading={savingAi}
          error={aiError}
          onConfirm={() => saveAi(true)}
          onCancel={() => {
            setAskingAi(false)
            setAiError(null)
          }}
        />
      )}
      {editing && <EditOrganizationDrawer organization={query.data} onClose={() => setEditing(false)} onReload={() => finishEditing()} onSaved={() => finishEditing('Organization name saved.')} />}
    </>
  )
}
