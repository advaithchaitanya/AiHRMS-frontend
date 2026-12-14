/**
 * Purpose: Assembles the routes: sign-in inside the auth layout, and Home plus every registered
 * module's routes inside the tenant admin layout behind the tenant admin guard. The router is
 * created on demand so nothing subscribes to browser history unless this app is mounted.
 */
import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '../auth/LoginPage.jsx'
import { RequireTenantAdmin } from '../auth/RequireTenantAdmin.jsx'
import { APP_PATHS } from './config/appPaths.js'
import { MODULES } from './config/moduleRegistry.js'
import { HomePage } from './home/HomePage.jsx'
import { AuthLayout } from './layouts/AuthLayout.jsx'
import { TenantAdminLayout } from './layouts/TenantAdminLayout.jsx'
import { NotFoundPage } from './NotFoundPage.jsx'

export function createAppRouter() {
  return createBrowserRouter([
    {
      element: <AuthLayout />,
      children: [{ path: APP_PATHS.login, element: <LoginPage /> }],
    },
    {
      path: APP_PATHS.root,
      element: (
        <RequireTenantAdmin>
          <TenantAdminLayout />
        </RequireTenantAdmin>
      ),
      children: [
        { index: true, element: <Navigate to={APP_PATHS.home} replace /> },
        { path: APP_PATHS.home, element: <HomePage /> },
        ...MODULES.flatMap((module) => module.routes),
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ])
}
