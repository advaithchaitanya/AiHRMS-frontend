/**
 * Purpose: Confirmation prompt built on Modal, e.g. "Discard unsaved changes?". The cancel
 * button receives initial focus so Enter never confirms a destructive choice by accident. `loading`
 * and `error` are for a confirmation that waits for the server.
 */
import { Button } from '../buttons/Button.jsx'
import { cx } from '../../utils/cx.js'
import { FormAlert } from '../feedback/FormAlert.jsx'
import { Modal } from './Modal.jsx'

export function ConfirmDialog({ title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary', loading = false, confirmDisabled = false, error, onConfirm, onCancel, children }) {
  return (
    <Modal title={title} description={description} onClose={() => !loading && onCancel()} role="alertdialog" closeOnBackdrop={false}>
      {children}
      {error && (
        <div className="mt-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <div className={cx('flex flex-wrap justify-end gap-2.5', !error && 'mt-6')}>
        <Button data-autofocus onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} disabled={confirmDisabled} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}

/** The standard prompt shown when a drawer or page with a dirty draft is closed. */
export function DiscardChangesDialog({ onDiscard, onKeepEditing }) {
  return (
    <ConfirmDialog
      title="Discard unsaved changes?"
      description="Your changes haven't been saved. If you leave now, they will be lost."
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      tone="danger"
      onConfirm={onDiscard}
      onCancel={onKeepEditing}
    />
  )
}
