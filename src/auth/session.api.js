/**
 * Purpose: The only adapter for sign-in, session restore and sign-out (docs/API_CONTRACT.md §1).
 * It normalizes the session response into { user, tenant }.
 *
 * BACKEND STATUS: served by nxt_hrms_backend (POST /auth/login with email, GET /auth/session,
 * POST /auth/logout), so SESSION_AVAILABLE is true.
 * The password is passed straight to the request body and never logged or stored.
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
    return normalizeSession(await http.get('/auth/session', { signal }))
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
