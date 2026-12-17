/**
 * Purpose: The error line of an edit drawer. When the record changed or was archived meanwhile, it adds a
 * button that loads the list again; until then, everything typed stays in the form.
 */
import { isStale } from '../../../shared/api/apiError.js'

/** @param {{ error: object, onReload: () => void }} props */
export function SaveError({ error, onReload }) {
  return (
    <>
      {error.message}
      {isStale(error) && (
        <>
          {'. What you typed is still here. '}
          <button type="button" className="font-semibold text-primary hover:underline" onClick={onReload}>
            Discard it and reload the list
          </button>
        </>
      )}
    </>
  )
}
