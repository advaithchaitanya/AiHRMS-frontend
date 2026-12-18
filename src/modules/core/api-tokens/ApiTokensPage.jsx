/**
 * Purpose: The administrator's own API tokens: list (with what each may do), create and revoke. A new token is
 * shown once and lives only in this page's state until that dialog closes. ?token=<id> (a link from the audit log)
 * marks that token and also lists revoked ones.
 */
import { Ban, KeySquare, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { APP_PATHS } from '../../../app/config/appPaths.js'
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { PagedTable } from '../../../shared/ui/data-display/PagedTable.jsx'
import { Tag } from '../../../shared/ui/data-display/Tag.jsx'
import { EmptyState } from '../../../shared/ui/feedback/EmptyState.jsx'
import { useToast } from '../../../shared/ui/feedback/ToastProvider.jsx'
import { PageHeader } from '../../../shared/ui/layout/PageHeader.jsx'
import { BackButton } from '../../../shared/ui/navigation/BackButton.jsx'
import { ConfirmDialog } from '../../../shared/ui/overlays/ConfirmDialog.jsx'
import { SecretDialog } from '../../../shared/ui/overlays/SecretDialog.jsx'
import { formatDate, formatDateTime } from '../../../shared/utils/formatDate.js'
import { actionsColumn } from '../components/recordColumns.jsx'
import { CORE_PATHS } from '../paths.js'
import { API_TOKENS_AVAILABLE, describeScopes, listApiTokens, revokeApiToken } from './apiTokens.api.js'
import { CreateTokenDrawer } from './CreateTokenDrawer.jsx'

const STATUS = {
  active: { label: 'Active', tone: 'success' },
  expired: { label: 'Expired', tone: 'warning' },
  revoked: { label: 'Revoked', tone: 'neutral' },
}

const columnsFor = (markedId) => [
  {
    key: 'name',
    header: 'Name',
    className: 'min-w-40 font-medium text-ink',
    render: (row) => (
      <>
        <span className="[overflow-wrap:anywhere]">{row.name}</span>
        {row.id === markedId && (
          <Tag tone="primary" className="ml-2">
            From the audit log
          </Tag>
        )}
      </>
    ),
  },
  { key: 'access', header: 'Access', className: 'min-w-32', render: (row) => describeScopes(row.scopes) },
  { key: 'status', header: 'Status', render: (row) => <Tag tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Tag> },
  { key: 'created', header: 'Created', className: 'whitespace-nowrap', render: (row) => formatDate(row.createdAt) },
  { key: 'expires', header: 'Expires', className: 'whitespace-nowrap', render: (row) => formatDate(row.expiresAt) },
  { key: 'used', header: 'Last used', className: 'whitespace-nowrap', render: (row) => formatDateTime(row.lastUsedAt) || <span className="text-ink-2">Never</span> },
]

function RevokeDialog({ token, onClose, onRevoked }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleConfirm() {
    setBusy(true)
    setError(null)
    try {
      await revokeApiToken(token.id)
      onRevoked()
    } catch (failure) {
      setError(failure.message || "The token couldn't be revoked. Try again.")
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      title={`Revoke ${token.name}?`}
      description="Whatever uses this token stops working at once. This can't be undone."
      confirmLabel="Revoke token"
      tone="danger"
      loading={busy}
      error={error}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  )
}

export function ApiTokensPage() {
  const toast = useToast()
  const [params] = useSearchParams()
  const markedId = params.get('token')
  const [includeRevoked, setIncludeRevoked] = useState(Boolean(markedId))
  const [version, setVersion] = useState(0)
  const [creating, setCreating] = useState(false)
  const [newToken, setNewToken] = useState(null) // the token itself, only while it is shown
  const [revoking, setRevoking] = useState(null)
  const query = usePagedQuery((page, signal) => listApiTokens({ includeRevoked, page }, signal), ['api-tokens', includeRevoked], version)
  const reload = () => setVersion((current) => current + 1)

  return (
    <>
      <BackButton to={CORE_PATHS.setup} label="Back to setup overview" />
      <PageHeader
        breadcrumbs={[{ label: 'Home', to: APP_PATHS.home }, { label: 'Setup', to: CORE_PATHS.setup }, { label: 'API tokens' }]}
        title="API tokens"
        description="Access for AI clients, such as Claude Code: read-only unless you let a token make changes. You see only your own tokens, and changing your password revokes them all."
      />

      <div className="mt-6 mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-[13px] text-ink-body">
          <input type="checkbox" className="size-4 accent-primary" checked={includeRevoked} onChange={(event) => setIncludeRevoked(event.target.checked)} />
          Show revoked tokens
        </label>
        <Button variant="primary" icon={Plus} disabled={!API_TOKENS_AVAILABLE} onClick={() => setCreating(true)}>
          Create token
        </Button>
      </div>

      <PagedTable
        caption="API tokens"
        query={query}
        columns={[
          ...columnsFor(markedId),
          actionsColumn((row) =>
            row.status === 'revoked' ? null : (
              <Button size="sm" icon={Ban} aria-label={`Revoke ${row.name}`} onClick={() => setRevoking(row)}>
                Revoke
              </Button>
            ),
          ),
        ]}
        noun={['token', 'tokens']}
        empty={<EmptyState icon={KeySquare} title="No API tokens" description="Create one to let an AI client read your organization's data." />}
      />

      {creating && (
        <CreateTokenDrawer
          onClose={() => setCreating(false)}
          onUnsure={reload}
          onCreated={(token) => {
            setCreating(false)
            setNewToken(token)
            reload()
          }}
        />
      )}
      {newToken && (
        <SecretDialog
          title="Your new API token"
          description="Copy it now and treat it like a password: anyone who has it can read your organization's data."
          secret={newToken}
          note="If it is lost, revoke it and create another."
          onClose={() => setNewToken(null)}
        />
      )}
      {revoking && (
        <RevokeDialog
          token={revoking}
          onClose={() => setRevoking(null)}
          onRevoked={() => {
            setRevoking(null)
            reload()
            toast.show('Token revoked.')
          }}
        />
      )}
    </>
  )
}
