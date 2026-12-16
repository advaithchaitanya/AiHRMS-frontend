/**
 * Purpose: Organization details page: the company's name, code, status and creation date, read-only
 * until the backend can save changes. Shows genuine loading, error and not-connected states.
 */
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { useSession } from '../../../auth/useSession.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Tag } from '../../../shared/ui/data-display/Tag.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { Card } from '../../../shared/ui/layout/Card.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { formatDate } from '../../../shared/utils/formatDate.js'
import { CORE_PATHS } from '../paths.js'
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
  const { tenant } = useSession()
  const query = useApiQuery((signal) => getOrganization(signal), ['organization', tenant?.id])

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
        description="Your company's details. They can't be edited here yet."
      />
      {body}
    </>
  )
}
