/**
 * Purpose: The password rules, shared by employee creation and changing one's own password. The
 * backend repeats every check; bcrypt only uses the first 72 bytes, so longer passwords are refused.
 */
export const PASSWORD_MIN = 12
const PASSWORD_MAX_BYTES = 72

/**
 * @param {string} password
 * @param {{ email?: string, code?: string }} [owner]  the password can't equal either of them
 * @returns {string|null}  what is wrong, or null
 */
export function passwordProblem(password, { email = '', code = '' } = {}) {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return 'This password is too long. Use a shorter one.'
  if (password.trim() !== password) return "The password can't start or end with a space."
  const lower = password.toLowerCase()
  if ([email, code].some((text) => text.trim() && lower === text.trim().toLowerCase())) return "The password can't be the same as the email or employee code."
  return null
}
