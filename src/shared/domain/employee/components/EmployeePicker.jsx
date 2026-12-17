/**
 * Purpose: Form field for choosing one active employee, searched by name or code on the server. Shows
 * the chosen employee with a remove button, and the search box otherwise. Works with the keyboard
 * (arrows, Enter, Escape).
 */
import { X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useApiQuery } from '../../../hooks/useApiQuery.js'
import { useDebounce } from '../../../hooks/useDebounce.js'
import { IconButton } from '../../../ui/buttons/IconButton.jsx'
import { Avatar } from '../../../ui/data-display/Avatar.jsx'
import { controlClass, FormField } from '../../../ui/inputs/FormField.jsx'
import { SEARCH_MAX } from '../../../ui/inputs/SearchInput.jsx'
import { cx } from '../../../utils/cx.js'
import { formatPersonName, getInitials } from '../../../utils/getInitials.js'
import { lookupEmployees } from '../employeeLookup.api.js'

function Person({ person }) {
  return (
    <>
      <Avatar initials={getInitials(person.firstName, person.lastName)} size="sm" />
      <span className="min-w-0 flex-1 text-[13px] text-ink [overflow-wrap:anywhere]">{formatPersonName(person)}</span>
      <span className="text-xs text-ink-2">{person.code}</span>
    </>
  )
}

/**
 * @param {{ label: string, value: object|null, onChange: (person: object|null) => void, help?: string, error?: string,
 *           required?: boolean, excludeId?: string }} props
 *   value: { id, firstName, middleName, lastName, code }. excludeId: an employee who can't be chosen.
 */
export function EmployeePicker({ label, value, onChange, help, error, required, excludeId }) {
  const listId = useId()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  // Choosing and removing swap the control, so keyboard focus has to follow.
  const moveFocus = useRef(false)
  const search = useDebounce(text.trim())
  const query = useApiQuery((signal) => (open ? lookupEmployees({ search }, signal) : Promise.resolve([])), ['employee-picker', open, search])
  const people = (query.data ?? []).filter((person) => person.id !== excludeId)
  const active = people[activeIndex]

  function choose(person) {
    moveFocus.current = true
    setText('')
    setOpen(false)
    onChange(person)
  }

  const focusIfMoved = (node) => {
    if (node && moveFocus.current) {
      moveFocus.current = false
      node.focus()
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) setOpen(true)
      else if (people.length) setActiveIndex((index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + people.length) % people.length)
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (active && !query.loading) choose(active)
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation() // closes the list, not the drawer around it
      setOpen(false)
    }
  }

  if (value) {
    return (
      <FormField label={label} required={required} help={help} error={error}>
        {({ id, describedBy, invalid }) => (
          <div id={id} role="group" aria-label={label} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cx(controlClass(invalid), 'flex items-center gap-2 py-1 pr-1')}>
            <Person person={value} />
            <IconButton
              ref={focusIfMoved}
              icon={X}
              size={16}
              label={`Remove ${formatPersonName(value)}`}
              onClick={() => {
                moveFocus.current = true
                onChange(null)
              }}
            />
          </div>
        )}
      </FormField>
    )
  }

  let message = null
  if (query.error) message = "Employees couldn't be loaded. Change the search text to try again."
  else if (query.loading && people.length === 0) message = 'Searching…'
  else if (people.length === 0) message = search ? 'No active employee matches.' : 'There are no active employees yet.'

  return (
    <FormField label={label} required={required} help={help} error={error}>
      {({ id, describedBy, invalid }) => (
        <>
          <input
            ref={focusIfMoved}
            id={id}
            type="text"
            maxLength={SEARCH_MAX}
            role="combobox"
            autoComplete="off"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={open && active ? `${listId}-${activeIndex}` : undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            placeholder="Search by name or employee code"
            className={controlClass(invalid)}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setActiveIndex(0)
              setOpen(true)
            }}
            onClick={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={handleKeyDown}
          />
          {open && (
            <div className="mt-1 max-h-56 overflow-auto rounded-md border border-line bg-surface shadow-sm" aria-busy={query.loading || undefined}>
              {message ? (
                <p role="status" className="px-3 py-2.5 text-[13px] text-ink-2">
                  {message}
                </p>
              ) : (
                <ul id={listId} role="listbox" aria-label={label} className={cx(query.loading && 'opacity-60')}>
                  {people.map((person, index) => (
                    <li
                      key={person.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      // Keeps the focus in the search box, so the list doesn't close before the click.
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => choose(person)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={cx('flex cursor-pointer items-center gap-2 px-3 py-2', index === activeIndex && 'bg-selected')}
                    >
                      <Person person={person} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </FormField>
  )
}
