/**
 * Purpose: Centralizes the API base URL, JSON request setup, cookie credentials, query strings,
 * and turning backend responses and network failures into ApiError.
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

/**
 * @param {string} path  path below the API base, e.g. '/departments'
 * @param {{ method?: string, body?: unknown, signal?: AbortSignal }} [options]
 */
export async function request(path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      // Session cookie (httpOnly) travels with every request; no token is stored in the browser.
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        // Cross-site forms cannot set custom headers, so the backend can use it as a CSRF check.
        'X-Requested-With': 'XMLHttpRequest',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError({ status: 0, code: ERROR_CODES.NETWORK_ERROR, message: 'Cannot reach the server. Check your connection and try again.' })
  }

  if (response.status === 204) return null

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
    throw new ApiError({
      status: response.status,
      code: error?.code || 'HTTP_ERROR',
      message: error?.message || `Request failed with status ${response.status}.`,
      details: error?.details,
    })
  }

  return data
}

export const http = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
}
