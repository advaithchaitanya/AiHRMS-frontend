/**
 * Purpose: The only screen an administrator with a temporary password can use (the backend refuses
 * everything else until it is changed). Signing out is the other way on.
 */
import { AuthCard } from './AuthCard.jsx'
import { ChangePasswordFields } from './ChangePasswordFields.jsx'
import { useChangePassword } from './useChangePassword.js'
import { useSession } from './useSession.js'
import { Button } from '../shared/ui/buttons/Button.jsx'
import { FormAlert } from '../shared/ui/feedback/FormAlert.jsx'
import { useToast } from '../shared/ui/feedback/ToastProvider.jsx'

export function RequiredPasswordChange() {
  const { signOut } = useSession()
  const toast = useToast()
  const form = useChangePassword({ onChanged: () => toast.show('Password changed.') })

  async function handleSignOut() {
    try {
      await signOut()
    } catch {
      toast.show("Sign-out couldn't be confirmed by the server. Close the browser to end the session.", 'error')
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-4 sm:p-6">
      <AuthCard title="Choose a new password." description="You signed in with a temporary password. Replace it to continue.">
        <form onSubmit={form.handleSubmit} noValidate className="mt-[25px]">
          <ChangePasswordFields form={form} currentLabel="Temporary password" />
          <FormAlert>{form.formError}</FormAlert>
          <Button type="submit" variant="primary" loading={form.submitting} className="w-full">
            {form.submitting ? 'Saving…' : 'Save and continue'}
          </Button>
          <Button variant="text" onClick={handleSignOut} disabled={form.submitting} className="mt-2.5 w-full">
            Sign out
          </Button>
        </form>
      </AuthCard>
    </main>
  )
}
