/**
 * Purpose: Creates an API token: a name, when it expires and, once the backend offers any, what it may change
 * besides reading (with a warning). Hands the token to the caller once.
 */
import { useState } from 'react'
import { saveMessage } from '../../../shared/api/apiError.js'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'
import { CheckboxGroup } from '../../../shared/ui/inputs/CheckboxGroup.jsx'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../shared/ui/inputs/Select.jsx'
import { formatDate } from '../../../shared/utils/formatDate.js'
import { createApiToken, OFFERED_WRITE_SCOPES, TOKEN_NAME_MAX, TOKEN_SCOPES } from './apiTokens.api.js'

const DAYS = [7, 30, 90, 180, 365]
const DEFAULT_DAYS = '90'
const DAY_MS = 24 * 60 * 60 * 1000
const WRITE_OPTIONS = TOKEN_SCOPES.filter((scope) => OFFERED_WRITE_SCOPES.includes(scope.value))

/** @param {{ onClose: () => void, onUnsure: () => void, onCreated: (token: string) => void }} props  onUnsure: no answer came, so it may exist */
export function CreateTokenDrawer({ onClose, onUnsure, onCreated }) {
  const [name, setName] = useState('')
  const [days, setDays] = useState(DEFAULT_DAYS)
  const [writeScopes, setWriteScopes] = useState([])
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    setFormError(null)
    setErrors({})
    if (!name.trim()) {
      setErrors({ name: 'Enter a name.' })
      return
    }
    setSubmitting(true)
    try {
      onCreated(await createApiToken({ name: name.trim(), writeScopes, expiresInDays: Number(days) }))
    } catch (error) {
      setErrors(error?.fieldErrors ?? {})
      setFormError(error)
      setSubmitting(false)
      if (error?.status === 0) onUnsure()
    }
  }

  let message = saveMessage(formError)
  if (formError?.status === 0) message += ' The token may have been created. If it is in the list, revoke it: it can’t be shown any more.'

  return (
    <Drawer
      title="Create API token"
      description={writeScopes.length > 0 ? "Lets an AI client, such as Claude Code, read your organization's data and make the changes you choose, as you." : "Lets an AI client, such as Claude Code, read your organization's data as you."}
      submitLabel="Create token"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={name !== '' || days !== DEFAULT_DAYS || writeScopes.length > 0}
      error={message}
    >
      <Input label="Name" required maxLength={TOKEN_NAME_MAX} autoComplete="off" help="Where you will use it, e.g. Claude Code on my laptop." value={name} error={errors.name} onChange={(event) => setName(event.target.value)} />
      <Select
        label="Expires after"
        required
        help={`It stops working on ${formatDate(new Date(Date.now() + Number(days) * DAY_MS).toISOString())}.`}
        options={DAYS.map((count) => ({ value: String(count), label: `${count} days` }))}
        value={days}
        error={errors.expiresInDays}
        onChange={(event) => setDays(event.target.value)}
      />
      {WRITE_OPTIONS.length > 0 && (
        <CheckboxGroup label="It may also" help="Leave all unticked for a read-only token. You can't add these to a token later." options={WRITE_OPTIONS} value={writeScopes} error={errors.scopes} onChange={setWriteScopes} />
      )}
      <div className="rounded-md border border-line bg-canvas p-3 text-[13px] text-ink-body">
        <p className="font-semibold text-ink">{writeScopes.length > 0 ? 'Read access' : 'Read-only access'}</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>It can read departments, designations, field settings, setup progress, the audit log without values, and each employee&apos;s code, name, department, designation, office email and status.</li>
          <li>It can&apos;t read other personal details, custom field values, records or files{writeScopes.length > 0 ? '.' : ', and it can’t change anything.'}</li>
        </ul>
      </div>
      {writeScopes.length > 0 && (
        <div role="note" className="mt-3 rounded-md border border-warning bg-warning-soft p-3 text-[13px] text-ink-body">
          <p className="font-semibold text-ink">This token can change data</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>Changes work only while Allow AI changes is on, on Organization details.</li>
            <li>The AI shows a preview first, and must ask you before each change. Never set the change tools to “Always allow” in your AI client.</li>
            <li>Every change is recorded in the audit log with this token&apos;s name.</li>
          </ul>
        </div>
      )}
    </Drawer>
  )
}
