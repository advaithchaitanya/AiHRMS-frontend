/**
 * Purpose: The actions on an employee's profile: edit, change status and reset password, with the
 * drawer or dialog of each. An administrator can't change their own status or reset their own password.
 */
import { KeyRound, Pencil, UserCog } from 'lucide-react'
import { useState } from 'react'
import { useSession } from '../../../../auth/useSession.js'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { useToast } from '../../../../shared/ui/feedback/ToastProvider.jsx'
import { formatPersonName } from '../../../../shared/utils/getInitials.js'
import { statusLabel } from '../components/employmentStatus.js'
import { EMPLOYEE_EDITING_AVAILABLE } from '../employees.api.js'
import { ChangeStatusDrawer } from './ChangeStatusDrawer.jsx'
import { EditEmployeeDrawer } from './EditEmployeeDrawer.jsx'
import { ResetPasswordDialog } from './ResetPasswordDialog.jsx'

/**
 * @param {{ profile: object, sections: object[], reloading: boolean, onReload: () => void }} props
 *   onReload: load the employee and the configuration again; reloading: until that is done, nothing opens, as it
 *   would start from old data.
 */
export function EmployeeActions({ profile, sections, reloading, onReload }) {
  const { user, refresh } = useSession()
  const toast = useToast()
  const [open, setOpen] = useState(null) // null | 'edit' | 'status' | 'password'
  const self = user?.id === profile.id
  const name = formatPersonName(profile)

  function finish(message) {
    setOpen(null)
    onReload()
    if (message) toast.show(message)
    if (self) refresh() // the header shows the administrator's own name
  }

  if (!EMPLOYEE_EDITING_AVAILABLE) return null

  let passwordReason
  if (self) passwordReason = 'Use Change password at the top of the page for your own password.'
  else if (profile.employmentStatus !== 'ACTIVE') passwordReason = 'Only an active employee can sign in.'

  return (
    <>
      <Button variant="primary" icon={Pencil} onClick={() => setOpen('edit')}>
        Edit
      </Button>
      <Button icon={UserCog} disabled={self} title={self ? "You can't change your own status." : undefined} onClick={() => setOpen('status')}>
        Change status
      </Button>
      <Button icon={KeyRound} disabled={Boolean(passwordReason)} title={passwordReason} onClick={() => setOpen('password')}>
        Reset password
      </Button>

      {!reloading && open === 'edit' && <EditEmployeeDrawer profile={profile} sections={sections} onClose={() => setOpen(null)} onReload={() => finish()} onSaved={() => finish('Changes saved.')} />}
      {!reloading && open === 'status' && <ChangeStatusDrawer profile={profile} onClose={() => setOpen(null)} onChanged={(status) => finish(`${name} is now ${statusLabel(status).toLowerCase()}.`)} />}
      {!reloading && open === 'password' && <ResetPasswordDialog profile={profile} onClose={() => finish()} />}
    </>
  )
}
