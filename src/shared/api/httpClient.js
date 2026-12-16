/**
 * Purpose: Centralizes the API base URL, JSON and form-data request setup, cookie credentials, query
 * strings, turning backend responses and network failures into ApiError, and reporting responses
 * that mean the session has ended or needs a new password.
 */
import { ApiError, ERROR_CODES } from './apiError.js'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

/** Builds "?a=1&b=2" from an object, skipping null, undefined and empty strings. */
export function toQueryString(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => search.append(key, String(v)))
    else search.append(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

let sessionProblemListener = null

/**
 * Registers the one listener (SessionProvider) called when a response says the session has ended or
 * the password must be changed first. Returns the function that removes it.
 */
export function onSessionProblem(listener) {
  sessionProblemListener = listener
  return () => {
    if (sessionProblemListener === listener) sessionProblemListener = null
  }
}

/** JSON, or form-data when the body holds files: one part per file, and the JSON in `data` naming the part where each belongs. */
function encodeBody(body) {
  const files = []
  const json = JSON.stringify(body, (key, value) => (value instanceof File ? { upload: `file${files.push(value)}` } : value))
  if (files.length === 0) return { body: json, headers: { 'Content-Type': 'application/json' } }
  const form = new FormData()
  form.append('data', json)
  files.forEach((file, index) => form.append(`file${index + 1}`, file))
  return { body: form } // the browser sets the type itself, with the boundary
}

const networkError = () => new ApiError({ status: 0, code: ERROR_CODES.NETWORK_ERROR, message: 'Cannot reach the server. Check your connection and try again.' })

const isSessionProblem = (status, code) => (status === 401 && code !== ERROR_CODES.INVALID_CREDENTIALS) || code === ERROR_CODES.PASSWORD_CHANGE_REQUIRED

/**
 * @param {string} path  path below the API base, e.g. '/departments'
 * @param {{ method?: string, body?: unknown, as?: 'json'|'blob', signal?: AbortSignal, reportSession?: boolean }} [options]
 *   body: sent as JSON, or as form-data when it holds a File anywhere. as: 'blob' for a file.
 *   reportSession: false for the session check itself, whose 401 is an answer, not a problem.
 */
export async function request(path, { method = 'GET', body, as = 'json', signal, reportSession = true } = {}) {
  const encoded = body === undefined ? {} : encodeBody(body)
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      // Session cookie (httpOnly) travels with every request; no token is stored in the browser.
      credentials: 'include',
      headers: {
        Accept: as === 'blob' ? '*/*' : 'application/json',
        // Cross-site forms cannot set custom headers, so the backend can use it as a CSRF check.
        'X-Requested-With': 'XMLHttpRequest',
        ...encoded.headers,
      },
      body: encoded.body,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw networkError()
  }

  if (response.status === 204) return null
  if (as === 'blob' && response.ok) {
    return response.blob().catch((err) => {
      throw err?.name === 'AbortError' ? err : networkError() // the connection broke half-way
    })
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      if (response.ok) {
        throw new ApiError({ status: response.status, code: ERROR_CODES.MALFORMED_RESPONSE, message: 'The server sent a response the app could not read.' })
      }
    }
  }

  if (!response.ok) {
    const error = data?.error
    if (reportSession && isSessionProblem(response.status, error?.code)) sessionProblemListener?.()
    throw new ApiError({
      status: response.status,
      code: error?.code || 'HTTP_ERROR',
      message: error?.message || `Request failed with status ${response.status}.`,
      details: error?.details,
      requestId: error?.requestId,
    })
  }

  return data
}

export const http = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
}
