/**
 * Purpose: Joins conditional Tailwind class names. Only static class strings are passed in;
 * never build class names from database labels or values.
 */
export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}
