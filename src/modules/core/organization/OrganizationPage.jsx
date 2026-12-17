/**
 * Purpose: Organization details page: the company's name, code, status and creation date. The name can be
 * edited; the new one also appears in the header. Shows genuine loading, error and not-connected states.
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
import { formatDate } from '../../../shared/utils/formatDate.js'
import { CORE_PATHS } from '../paths.js'
import { EditOrganizationDrawer } from './EditOrganizationDrawer.jsx'
import { getOrganization } from './organization.api.js'

function Detail({ label, children }) {
  return (
    <div className="border-t border-line-soft py-3.5 first:border-t-0 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-[13px] text-ink-2">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-ink [overflow-wrap:anywhere] sm:mt-0">{children}</dd>
    </div>
  )
}

export function OrganizationPage() {
  const { tenant, refresh } = useSession()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const query = useApiQuery((signal) => getOrganization(signal), ['organization', tenant?.id])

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
        </dl>
      </Card>
    )

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'Organization details' }]}
        title="Organization details"
        description="Your company's details. Only the name can be changed."
        actions={
          <Button icon={Pencil} onClick={() => setEditing(true)} disabled={!query.data || query.loading}>
            Edit name
          </Button>
        }
      />
      {body}
      {editing && <EditOrganizationDrawer organization={query.data} onClose={() => setEditing(false)} onReload={() => finishEditing()} onSaved={() => finishEditing('Organization name saved.')} />}
    </>
  )
}
