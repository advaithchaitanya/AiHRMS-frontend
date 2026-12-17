/**
 * Purpose: What an employee's name, code and date of birth may hold (docs/API_CONTRACT.md §10.1). The
 * backend repeats every check. Each rule takes a trimmed value and returns what is wrong, or null.
 */
const AGE_MIN = 18
export const BIRTH_DATE_MIN = '1900-01-01'

// Any script. The two joiners are part of the spelling in some (Malayalam, Sinhala, Persian), so they may stand inside a word.
const INNER_JOINERS = /(?<=[\p{L}\p{M}])[‌‍](?=[\p{L}\p{M}])/gu
const NAME_PATTERN = /^(?=.*\p{L})[\p{L}\p{M} .'’-]+$/u
const CODE_PATTERN = /^[A-Za-z0-9/._-]+$/

export const nameProblem = (name) => (NAME_PATTERN.test(name.replace(INNER_JOINERS, '')) ? null : 'Use only letters, spaces, apostrophes, hyphens and dots.')

export const codeProblem = (code) => (CODE_PATTERN.test(code) ? null : 'Use only letters, digits and - _ / .')

/** The last birthday that makes someone old enough today, as YYYY-MM-DD. */
export function birthDateMax() {
  const today = new Date().toLocaleDateString('sv') // sv: YYYY-MM-DD
  const year = Number(today.slice(0, 4)) - AGE_MIN
  const isLeapDay = today.endsWith('-02-29') // 18 years before a leap year is never one
  return isLeapDay ? `${year}-02-28` : `${year}${today.slice(4)}`
}

export function birthDateProblem(date) {
  if (date < BIRTH_DATE_MIN) return 'Enter a year from 1900.'
  if (date > new Date().toLocaleDateString('sv')) return 'This date is in the future.'
  return date > birthDateMax() ? `The employee must be at least ${AGE_MIN} years old.` : null
}
