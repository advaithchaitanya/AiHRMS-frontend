/**
 * Purpose: Creates a read-only API token: a name and when it expires. Hands the token to the caller once.
 */
import { useState } from 'react'
import { saveMessage } from '../../../shared/api/apiError.js'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../shared/ui/inputs/Select.jsx'
import { formatDate } from '../../../shared/utils/formatDate.js'
import { createApiToken, TOKEN_NAME_MAX } from './apiTokens.api.js'

const DAYS = [7, 30, 90, 180, 365]
const DEFAULT_DAYS = '90'
const DAY_MS = 24 * 60 * 60 * 1000

/** @param {{ onClose: () => void, onUnsure: () => void, onCreated: (token: string) => void }} props  onUnsure: no answer came, so it may exist */
export function CreateTokenDrawer({ onClose, onUnsure, onCreated }) {
  const [name, setName] = useState('')
  const [days, setDays] = useState(DEFAULT_DAYS)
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
      onCreated(await createApiToken({ name: name.trim(), expiresInDays: Number(days) }))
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
      description="Lets an AI client, such as Claude Code, read your organization's data as you."
      submitLabel="Create token"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={name !== '' || days !== DEFAULT_DAYS}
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
      <div className="rounded-md border border-line bg-canvas p-3 text-[13px] text-ink-body">
        <p className="font-semibold text-ink">Read-only access</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>It can read departments, designations, field settings, setup progress, the audit log without values, and each employee&apos;s code, name, department, designation, office email and status.</li>
          <li>It can&apos;t read other personal details, custom field values, records or files, and it can&apos;t change anything.</li>
        </ul>
      </div>
    </Drawer>
  )
}
