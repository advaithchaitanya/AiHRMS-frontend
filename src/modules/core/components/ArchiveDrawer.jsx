/**
 * Purpose: Archives a department or designation. Asks the server first what still depends on it, lets
 * the administrator choose where that goes, says what will happen, then archives. If something changed
 * in the meantime it checks again and keeps the choices.
 */
import { useState } from 'react'
import { saveMessage } from '../../../shared/api/apiError.js'
import { useApiQuery } from '../../../shared/hooks/useApiQuery.js'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { ErrorState } from '../../../shared/ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner.jsx'
import { Select } from '../../../shared/ui/inputs/Select.jsx'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'

const NAMES_SHOWN = 5
const DETACH = 'detach'

const count = (total, [singular, plural]) => `${total} ${total === 1 ? singular : plural}`

/**
 * @param {{
 *   noun: string, name: string, note?: string,
 *   loadPreview: (signal: AbortSignal) => Promise<{ alreadyArchived: boolean, dependants: Record<string, { total: number, names: string[] }> }>,
 *   groups: { key: string, param: string, noun: [string, string], detachLabel: string, detachEffect: string, options: { value: string, label: string }[] }[],
 *   targets: { loading: boolean, error: unknown, reload: () => void },
 *   onArchive: (moves: Record<string, string|null>) => Promise<void>,
 *   onClose: () => void, onReload: () => void }} props
 *   groups: the kinds of dependants that can be moved, with the targets offered for each;
 *   param is the name the API uses for the choice in its field errors.
 *   onArchive: gets a target id, or null to detach, for each kind that has dependants.
 */
export function ArchiveDrawer({ noun, name, note, loadPreview, groups, targets, onArchive, onClose, onReload }) {
  const preview = useApiQuery(loadPreview, [noun, name])
  const [choices, setChoices] = useState({})
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const affected = preview.data ? groups.filter((group) => preview.data.dependants[group.key]?.total > 0) : []
  // A chosen target that has since been archived is no longer offered, so it counts as not chosen.
  const choiceOf = (group) => {
    const value = choices[group.key] ?? ''
    return value === DETACH || group.options.some((option) => option.value === value) ? value : ''
  }
  const ready = Boolean(preview.data) && !preview.loading && !preview.data.alreadyArchived && affected.every((group) => choiceOf(group))

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting || !ready) return
    setSubmitting(true)
    setErrors({})
    setFormError(null)
    try {
      await onArchive(Object.fromEntries(affected.map((group) => [group.key, choiceOf(group) === DETACH ? null : choiceOf(group)])))
    } catch (error) {
      setErrors(error?.fieldErrors ?? {})
      setFormError(error?.status === 409 ? `Something changed since you opened this. Check the choices and try again. (${error.message})` : saveMessage(error) || `The ${noun} couldn't be archived. Try again.`)
      if (error?.status === 409 || error?.status === 400) {
        preview.reload()
        targets.reload()
      }
      setSubmitting(false)
    }
  }

  function describe(group) {
    const total = count(preview.data.dependants[group.key].total, group.noun)
    const choice = choiceOf(group)
    if (choice === DETACH) return `${total} ${group.detachEffect}.`
    return `${total} will move to ${group.options.find((option) => option.value === choice).label}.`
  }

  let body
  if (preview.error) body = <ErrorState error={preview.error} onRetry={preview.reload} />
  else if (!preview.data) body = <LoadingSpinner label="Checking what depends on it…" />
  else if (preview.data.alreadyArchived)
    body = (
      <div role="alert" className="text-[13px] text-ink-body">
        <p>This {noun} has already been archived by someone else.</p>
        <Button className="mt-3" onClick={onReload}>
          Reload the list
        </Button>
      </div>
    )
  else
    body = (
      <>
        {affected.length === 0 && <p className="mb-[18px] text-[13px] text-ink-body">Nothing needs to be moved.</p>}
        {affected.map((group) => {
          const { total, names } = preview.data.dependants[group.key]
          const shown = names.slice(0, NAMES_SHOWN)
          return (
            <section key={group.key} aria-label={group.noun[1]} className="mb-6 rounded-lg border border-line p-4">
              <h3 className="text-sm font-bold text-ink">{count(total, group.noun)}</h3>
              <ul className="mt-1.5 mb-4 text-[13px] text-ink-2">
                {shown.map((text, index) => (
                  <li key={index} className="[overflow-wrap:anywhere]">
                    {text}
                  </li>
                ))}
                {total > shown.length && <li>and {total - shown.length} more</li>}
              </ul>
              <Select
                className="mb-0"
                label={total === 1 ? 'Move it to' : 'Move them to'}
                required
                emptyLabel="Choose…"
                value={choiceOf(group)}
                onChange={(event) => setChoices((current) => ({ ...current, [group.key]: event.target.value }))}
                options={[{ value: DETACH, label: group.detachLabel }, ...group.options]}
                help={targets.error ? "The list to choose from couldn't be loaded." : targets.loading ? 'Loading…' : undefined}
                error={errors[group.param]}
              />
            </section>
          )
        })}
        {ready && (
          <section aria-label="What will happen" aria-live="polite" className="rounded-lg bg-canvas p-4 text-[13px] text-ink-body">
            <h3 className="mb-1.5 font-bold text-ink">What will happen</h3>
            <ul className="list-disc space-y-1 pl-4">
              {affected.map((group) => (
                <li key={group.key}>{describe(group)}</li>
              ))}
              <li>
                {name} will be archived and no longer offered in forms. You can restore it later
                {affected.length > 0 && ', but whatever moved stays where it is'}.
              </li>
            </ul>
          </section>
        )}
        {note && <p className="mt-4 text-xs text-ink-2">{note}</p>}
      </>
    )

  return (
    <Drawer
      title={`Archive ${name}?`}
      description={`Nothing is deleted. Former and inactive employees keep this ${noun} on their record.`}
      submitLabel={`Archive ${noun}`}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitDisabled={!ready}
      error={formError}
    >
      {body}
    </Drawer>
  )
}
