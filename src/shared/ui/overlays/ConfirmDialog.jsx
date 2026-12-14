/**
 * Purpose: Confirmation prompt built on Modal, e.g. "Discard unsaved changes?". The cancel
 * button receives initial focus so Enter never confirms a destructive choice by accident.
 */
import { Button } from '../buttons/Button.jsx'
import { Modal } from './Modal.jsx'

export function ConfirmDialog({ title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary', onConfirm, onCancel }) {
  return (
    <Modal title={title} description={description} onClose={onCancel} role="alertdialog" closeOnBackdrop={false}>
      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <Button data-autofocus onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm}>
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
