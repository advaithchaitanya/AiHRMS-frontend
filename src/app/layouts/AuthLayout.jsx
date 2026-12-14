/**
 * Purpose: Signed-out frame (V4.1 .login-shell): a centered card on the canvas background.
 */
import { Outlet } from 'react-router'

export function AuthLayout() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-4 sm:p-6">
      <Outlet />
    </main>
  )
}
