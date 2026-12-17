/**
 * Purpose: The single error type for API work. Mirrors the backend error shape
 * { error: { code, message, details?, requestId? } } and adds client-side codes for network failures and
 * endpoints the backend does not provide yet.
 */

export const ERROR_CODES = Object.freeze({
  NETWORK_ERROR: 'NETWORK_ERROR',
  ENDPOINT_UNAVAILABLE: 'ENDPOINT_UNAVAILABLE',
  MALFORMED_RESPONSE: 'MALFORMED_RESPONSE',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  PASSWORD_CHANGE_REQUIRED: 'PASSWORD_CHANGE_REQUIRED',
})

export class ApiError extends Error {
  constructor({ status, code, message, details, requestId }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.requestId = requestId
  }

  /**
   * Field-level messages from a VALIDATION_ERROR / CONFLICT: { fieldName: message }. The backend has
   * two shapes: /core sends details.fields, the general API sends details: [{ path, message }] (the
   * first message per path is kept).
   */
  get fieldErrors() {
    if (Array.isArray(this.details)) {
      const fields = {}
      for (const { path, message } of this.details) if (path && !(path in fields)) fields[path] = message
      return fields
    }
    return this.details?.fields && typeof this.details.fields === 'object' ? this.details.fields : {}
  }
}

/**
 * Rejects without any network request. Used by API adapters whose endpoint is documented in
 * docs/API_CONTRACT.md but not implemented by the backend yet, so the UI can never mistake a
 * guessed call or placeholder for a real result.
 * @param {string} capability  human-readable name that fits "Not available yet: …", e.g. 'Departments'
 */
export function endpointUnavailable(capability) {
  return Promise.reject(
    new ApiError({
      status: 0,
      code: ERROR_CODES.ENDPOINT_UNAVAILABLE,
      message: `Not available yet: ${capability.toLowerCase()}. The backend doesn't provide this endpoint.`,
      details: { capability },
    }),
  )
}

export function isUnavailable(error) {
  return error?.code === ERROR_CODES.ENDPOINT_UNAVAILABLE
}

/** True when a save failed because the record changed or went away meanwhile, not because of one field. */
export function isStale(error) {
  // formFieldErrors: set by adapters that turn an error code into a message for one field.
  return error?.status === 404 || (error?.status === 409 && Object.keys({ ...error.fieldErrors, ...error.formFieldErrors }).length === 0)
}

export function isAbort(error) {
  return error?.name === 'AbortError'
}
