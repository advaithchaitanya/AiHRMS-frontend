/**
 * Purpose: Shows a secret once, such as a temporary password or a new API token, with a copy button. The
 * caller keeps the secret in component state only and drops it in onClose; it is never stored or logged.
 */
import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../buttons/Button.jsx'
import { Modal } from './Modal.jsx'

/** @param {{ title: string, description: string, secret: string, note: string, onClose: () => void }} props  note: what to do if it is lost */
export function SecretDialog({ title, description, secret, note, onClose }) {
  const [copied, setCopied] = useState(null) // null, true, or false when the browser refused

  async function copy() {
    try {
      await navigator.clipboard.writeText(secret)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  // Only the button closes it: Escape or a click outside could lose the secret.
  return (
    <Modal title={title} description={description} closeOnBackdrop={false}>
      <div className="mt-4 flex items-center gap-2 rounded-md border border-line bg-canvas p-3">
        <code className="min-w-0 flex-1 text-base font-semibold text-ink select-all [overflow-wrap:anywhere]">{secret}</code>
        <Button size="sm" icon={copied ? Check : Copy} onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <p role="status" className="mt-3 text-[13px] text-ink-body">
        {copied === false ? "It couldn't be copied. Select it and copy it yourself." : `It won't be shown again. ${note}`}
      </p>
      <div className="mt-6 flex justify-end">
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  )
}
