/**
 * Purpose: The only adapter for sign-in, session restore, sign-out and the administrator's own
 * password change (docs/API_CONTRACT.md §1). It normalizes the session response into { user, tenant }.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (POST /auth/login with email, GET /auth/session,
 * POST /auth/logout, POST /auth/change-password), so SESSION_AVAILABLE is true.
 * Passwords are passed straight to the request body and never logged or stored.
 */
import { ApiError, ERROR_CODES, endpointUnavailable } from '../shared/api/apiError.js'
import { http } from '../shared/api/httpClient.js'

export const SESSION_AVAILABLE = true

/** Converts the wire session into the app's shape; rejects anything without a user and tenant. */
function normalizeSession(data) {
  const user = data?.user
  const tenant = data?.tenant
  if (!user?.id || !tenant?.id) {
    throw new ApiError({ status: 200, code: ERROR_CODES.MALFORMED_RESPONSE, message: 'The session response is missing the user or the tenant.' })
  }
  return {
    user: {
      id: user.id,
      firstName: user.first_name ?? '',
      middleName: user.middle_name ?? '',
      lastName: user.last_name ?? '',
      email: user.office_email ?? '',
      photoUrl: user.photo_url ?? null,
      isTenantAdmin: user.is_tenant_admin === true,
      // True after an administrator's reset: nothing else works until the password is changed.
      passwordChangeRequired: user.password_change_required === true,
    },
    tenant: { id: tenant.id, name: tenant.name ?? '', code: tenant.code ?? '' },
  }
}

/** POST /auth/login — 200 with the session, 401 INVALID_CREDENTIALS, 429 RATE_LIMITED. */
export async function signIn({ email, password }, signal) {
  if (!SESSION_AVAILABLE) return endpointUnavailable('Sign-in')
  return normalizeSession(await http.post('/auth/login', { email, password }, { signal }))
}

/** GET /auth/session — 200 with the session, or 401 when signed out (resolved as null). */
export async function fetchSession(signal) {
  if (!SESSION_AVAILABLE) return endpointUnavailable('Sign-in')
  try {
    return normalizeSession(await http.get('/auth/session', { signal, reportSession: false }))
  } catch (error) {
    if (error?.status === 401) return null
    throw error
  }
}

/** POST /auth/logout — 204. */
export async function signOut() {
  if (!SESSION_AVAILABLE) return endpointUnavailable('Sign-out')
  await http.post('/auth/logout')
  return null
}

/**
 * POST /auth/change-password — 204 with a new session cookie; every other session and API token of
 * this administrator ends. 400 VALIDATION_ERROR with paths currentPassword / newPassword.
 */
export async function changePassword({ currentPassword, newPassword }) {
  if (!SESSION_AVAILABLE) return endpointUnavailable('Changing the password')
  await http.post('/auth/change-password', { currentPassword, newPassword })
  return null
}
