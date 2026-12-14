/**
 * Purpose: Mounts React in the HTML root with the app providers and router, and loads the global
 * Tailwind stylesheet.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { AppProviders } from './app/providers.jsx'
import { createAppRouter } from './app/router.jsx'
import './shared/styles/globals.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={createAppRouter()} />
    </AppProviders>
  </StrictMode>,
)
