/**
 * Purpose: "Page not found" screen for unknown URLs inside the portal, with a link back to Home.
 */
import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '../shared/ui/feedback/EmptyState.jsx'
import { APP_PATHS } from './config/appPaths.js'

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="This page doesn't exist or has moved."
      action={
        <Link to={APP_PATHS.home} className="text-[13px] font-semibold text-primary hover:underline">
          Go to Home
        </Link>
      }
    />
  )
}
