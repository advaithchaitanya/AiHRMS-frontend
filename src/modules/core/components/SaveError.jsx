/**
 * Purpose: The error line of an edit drawer. When the record changed or was archived meanwhile, it adds a
 * button that loads it again; until then, everything typed or chosen stays in the form.
 */
import { isStale, saveMessage } from '../../../shared/api/apiError.js'

/**
 * @param {{ error: object, stale?: boolean, what?: string, onReload: () => void }} props
 *   stale: whether only loading again can help. what: what is loaded again.
 */
export function SaveError({ error, stale = isStale(error), what = 'the list', onReload }) {
  return (
    <>
      {stale ? error.message.replace(/\.$/, '') : saveMessage(error)}
      {stale && (
        <>
          {'. Your changes are still here. '}
          <button type="button" className="font-semibold text-primary hover:underline" onClick={onReload}>
            Discard it and reload {what}
          </button>
        </>
      )}
    </>
  )
}
