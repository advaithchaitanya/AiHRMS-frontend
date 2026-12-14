/**
 * Purpose: Derives up to two display initials from name parts for avatars, falling back to an
 * empty string so callers can show a neutral icon instead.
 */
export function getInitials(...names) {
  const words = names
    .filter((n) => typeof n === 'string')
    .flatMap((n) => n.trim().split(/\s+/))
    .filter(Boolean)
  if (words.length === 0) return ''
  const first = Array.from(words[0])[0] ?? ''
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? '') : ''
  return (first + last).toUpperCase()
}

/** "First Middle Last" from a person-like object, skipping empty parts. */
export function formatPersonName(person) {
  if (!person) return ''
  return [person.firstName, person.middleName, person.lastName].filter((p) => typeof p === 'string' && p.trim()).join(' ')
}
