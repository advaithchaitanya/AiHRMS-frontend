/**
 * Purpose: "Back to …" button on nested screens. Goes back in history when the previous entry is
 * inside the app, otherwise navigates to the parent route so it never leaves the portal.
 */
import { ArrowLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { Button } from '../buttons/Button.jsx'

/** @param {{ to: string, label: string }} props  `to` is the parent route used as the fallback */
export function BackButton({ to, label }) {
  const navigate = useNavigate()
  const location = useLocation()

  // React Router marks the first entry of a session with key "default": no in-app history exists.
  const canGoBack = location.key !== 'default' && window.history.state?.idx > 0

  return (
    <div className="mb-[17px]">
      <Button size="sm" icon={ArrowLeft} onClick={() => (canGoBack ? navigate(-1) : navigate(to))}>
        {label}
      </Button>
    </div>
  )
}
