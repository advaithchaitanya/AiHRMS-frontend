/**
 * Purpose: Header account cluster (V4.1 .header-profile): the administrator's name and avatar,
 * changing the password and signing out. Reports a failed server sign-out instead of pretending it succeeded.
 */
import { KeyRound, LogOut } from 'lucide-react'
import { useState } from 'react'
import { ChangePasswordDrawer } from '../../auth/ChangePasswordDrawer.jsx'
import { useSession } from '../../auth/useSession.js'
import { IconButton } from '../../shared/ui/buttons/IconButton.jsx'
import { Avatar } from '../../shared/ui/data-display/Avatar.jsx'
import { useToast } from '../../shared/ui/feedback/ToastProvider.jsx'
import { formatPersonName, getInitials } from '../../shared/utils/getInitials.js'

export function AccountMenu() {
  const { user, signOut } = useSession()
  const toast = useToast()
  const [pending, setPending] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const name = formatPersonName(user) || user?.email

  async function handleSignOut() {
    setPending(true)
    try {
      await signOut()
    } catch {
      toast.show("Sign-out couldn't be confirmed by the server. Close the browser to end the session.", 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex items-center gap-[9px]">
      <span className="hidden max-w-48 truncate text-xs font-semibold text-ink-body lg:inline" title={name}>
        {name}
      </span>
      <Avatar initials={getInitials(user?.firstName, user?.lastName)} photoUrl={user?.photoUrl} name={name} />
      <IconButton icon={KeyRound} label="Change password" onClick={() => setChangingPassword(true)} />
      <IconButton icon={LogOut} label="Sign out" onClick={handleSignOut} disabled={pending} />
      {changingPassword && <ChangePasswordDrawer onClose={() => setChangingPassword(false)} />}
    </div>
  )
}
