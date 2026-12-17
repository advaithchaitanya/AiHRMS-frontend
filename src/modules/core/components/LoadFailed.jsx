/**
 * Purpose: The help line of a drop-down whose list didn't load, with a button that loads only that list
 * again, so what is already typed in the form stays.
 */

/** @param {{ what: string, onRetry: () => void }} props  what: e.g. "The departments" */
export function LoadFailed({ what, onRetry }) {
  return (
    <>
      {what} couldn&apos;t be loaded.{' '}
      <button type="button" className="font-semibold text-primary hover:underline" onClick={onRetry}>
        Try again
      </button>
    </>
  )
}
