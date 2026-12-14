/**
 * Purpose: Tenant administrator sign-in (V4.1 login card): work email and password with a
 * show/hide toggle, client-side format checks, a pending state that blocks repeat submits, and
 * clear messages for wrong credentials, rate limits, connection problems and an unavailable
 * login endpoint. No credentials are prefilled, logged or stored.
 */
import { Eye, EyeOff, Layers } from 'lucide-react'
import { useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { APP_PATHS } from '../app/config/appPaths.js'
import { ERROR_CODES, isUnavailable } from '../shared/api/apiError.js'
import { Button } from '../shared/ui/buttons/Button.jsx'
import { IconButton } from '../shared/ui/buttons/IconButton.jsx'
import { LoadingSpinner } from '../shared/ui/feedback/LoadingSpinner.jsx'
import { Input } from '../shared/ui/inputs/Input.jsx'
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
  const { status, signIn, restoreError } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  // The ref blocks a second submit even before the disabled state has re-rendered.
  const pendingRef = useRef(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
    <section className="w-full max-w-[420px] animate-appear rounded-xl border border-line bg-surface p-6 sm:p-9">
      <div className="flex items-center gap-3">
        <span className="grid size-[34px] place-items-center rounded-[7px] bg-primary text-white">
          <Layers aria-hidden="true" size={22} />
        </span>
        <strong className="text-xl tracking-[-0.5px] text-ink">HRMS</strong>
      </div>
      <h1 className="mt-6 mb-[7px] text-[27px] leading-tight font-bold tracking-[-0.7px] text-ink">Welcome back.</h1>
      <p className="text-[13px] text-ink-2">Sign in to your organization workspace.</p>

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
        <Input
          ref={passwordRef}
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password}
          addon={
            <IconButton
              icon={showPassword ? EyeOff : Eye}
              label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              size={20}
              onClick={() => setShowPassword((value) => !value)}
            />
          }
        />

        {topError && (
          <p role="alert" className="mb-[18px] rounded-md border border-error-soft bg-error-soft/50 px-3 py-2.5 text-[13px] text-error-strong">
            {topError}
          </p>
        )}

        <Button type="submit" variant="primary" loading={submitting} className="w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </section>
  )
}
