/**
 * Purpose: Change password from the account menu. Reports success only after the server confirms it.
 */
import { Drawer } from '../shared/ui/overlays/Drawer.jsx'
import { useToast } from '../shared/ui/feedback/ToastProvider.jsx'
import { ChangePasswordFields } from './ChangePasswordFields.jsx'
import { useChangePassword } from './useChangePassword.js'

/** @param {{ onClose: () => void }} props */
export function ChangePasswordDrawer({ onClose }) {
  const toast = useToast()
  const form = useChangePassword({
    onChanged: () => {
      toast.show('Password changed.')
      onClose()
    },
  })

  return (
    <Drawer
      title="Change password"
      description="You stay signed in here. Your other devices are signed out and your API tokens stop working."
      submitLabel="Change password"
      onClose={onClose}
      onSubmit={form.handleSubmit}
      submitting={form.submitting}
      dirty={form.dirty}
      error={form.formError}
    >
      <ChangePasswordFields form={form} />
    </Drawer>
  )
}
