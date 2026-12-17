/**
 * Purpose: Tenant administrator sign-in (V4.1 login card): work email and password with a
 * show/hide toggle, client-side format checks, a pending state that blocks repeat submits, and
 * clear messages for an ended session, wrong credentials, rate limits, connection problems and an
 * unavailable login endpoint. No credentials are prefilled, logged or stored.
 */
import { useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { APP_PATHS } from '../app/config/appPaths.js'
import { ERROR_CODES, isUnavailable } from '../shared/api/apiError.js'
import { Button } from '../shared/ui/buttons/Button.jsx'
import { FormAlert } from '../shared/ui/feedback/FormAlert.jsx'
import { LoadingSpinner } from '../shared/ui/feedback/LoadingSpinner.jsx'
import { Input } from '../shared/ui/inputs/Input.jsx'
import { PasswordInput } from '../shared/ui/inputs/PasswordInput.jsx'
import { AuthCard } from './AuthCard.jsx'
import { SESSION_AVAILABLE } from './session.api.js'
import { useSession } from './useSession.js'

// The backend defines no company-domain rule, so only the format is checked.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_MAX = 254 // employee.office_email is VARCHAR(254)

function validate({ email, password }) {
  const errors = {}
  const trimmed = email.trim()
  if (!trimmed) errors.email = 'Enter your work email.'
  else if (trimmed.length > EMAIL_MAX || !EMAIL_PATTERN.test(trimmed)) errors.email = 'Enter a valid email address, like name@company.com.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

function describeSignInError(error) {
  if (isUnavailable(error)) return error.message
  if (error?.code === ERROR_CODES.NETWORK_ERROR) return "Can't reach the server. Check your connection and try again."
  if (error?.status === 401) return 'The email or password is incorrect.'
  if (error?.status === 403) return 'This account is not allowed to sign in to the admin portal.'
  if (error?.status === 429) return 'Too many sign-in attempts. Wait a moment and try again.'
  return error?.message || 'Sign-in failed. Try again.'
}

export function LoginPage() {
  const { status, expired, signIn, restoreError } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  // The ref blocks a second submit even before the disabled state has re-rendered.
  const pendingRef = useRef(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from
  const redirectTo = from ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}` : APP_PATHS.home

  if (status === 'loading') return <LoadingSpinner label="Checking your session…" />
  if (status === 'authenticated') return <Navigate to={redirectTo} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (pendingRef.current) return

    const errors = validate({ email, password })
    setFieldErrors(errors)
    setFormError(null)
    if (errors.email) return emailRef.current?.focus()
    if (errors.password) return passwordRef.current?.focus()

    pendingRef.current = true
    setSubmitting(true)
    try {
      await signIn({ email: email.trim(), password })
      setPassword('')
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setFormError(describeSignInError(error))
    } finally {
      pendingRef.current = false
      setSubmitting(false)
    }
  }

  // An unavailable restore is already explained by the notice; other restore failures are shown.
  const topError = formError || (restoreError && !isUnavailable(restoreError) ? `Couldn't restore your session: ${restoreError.message}` : null)

  return (
    <AuthCard title="Welcome back." description="Sign in to your organization workspace.">
      {expired && (
        <p role="status" className="mt-5 rounded-md border border-line bg-canvas p-3 text-xs leading-relaxed text-ink-2">
          Your session has ended. Sign in again to continue where you were.
        </p>
      )}
      {!SESSION_AVAILABLE && (
        <p role="note" className="mt-5 rounded-md border border-line bg-canvas p-3 text-xs leading-relaxed text-ink-2">
          Sign-in isn't connected yet: the backend doesn't provide the login endpoint described in docs/API_CONTRACT.md.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-[25px]">
        <Input
          ref={emailRef}
          label="Work email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={EMAIL_MAX}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />
        <PasswordInput
          ref={passwordRef}
          label="Password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password}
        />

        <FormAlert>{topError}</FormAlert>

        <Button type="submit" variant="primary" loading={submitting} className="w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthCard>
  )
}
