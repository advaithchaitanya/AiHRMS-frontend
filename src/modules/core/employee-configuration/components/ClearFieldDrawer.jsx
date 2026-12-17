/**
 * Purpose: Clears an archived field for good. Shows what will be lost (a warning and every value, page by
 * page) and stays off until the administrator types the field's name. There is no undo.
 */
import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { fieldTypeLabel } from '../../../../shared/domain/fields/constants/fieldTypes.js'
import { normalizeFieldValue } from '../../../../shared/domain/fields/utils/normalizeFieldValue.js'
import { usePagedQuery } from '../../../../shared/hooks/usePagedQuery.js'
import { PagedTable } from '../../../../shared/ui/data-display/PagedTable.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Drawer } from '../../../../shared/ui/overlays/Drawer.jsx'
import { formatFileSize } from '../../../../shared/utils/formatFileSize.js'
import { clearField, previewFieldClear } from '../fieldConfiguration.api.js'
import { countRows } from './FieldArchive.jsx'

/** The value as plain text lines. */
function valueLines(field, raw) {
  const value = normalizeFieldValue(field, raw)
  const withNote = (text, note) => (note ? `${text} (${note})` : text)
  if (value.kind === 'text') return [withNote(value.text, value.note)]
  if (value.kind === 'tags') return [value.items.map((item) => withNote(item.label, item.note)).join(', ')]
  if (value.kind === 'files') return value.files.map((file) => withNote(file.name, formatFileSize(file.sizeBytes)))
  return ['Value not shown']
}

function PersonCell({ name, code }) {
  return (
    <>
      <span className="font-medium text-ink [overflow-wrap:anywhere]">{name}</span>
      <span className="block text-xs text-ink-2">{code}</span>
    </>
  )
}

/** Why there is nothing left to clear, or undefined. */
function goneReason(error) {
  if (error?.code === 'NOT_ARCHIVED') return "This field has been restored by someone else, so it wasn't cleared."
  if (error?.status === 404) return 'This field has already been cleared.'
  return undefined
}

/**
 * @param {{ categoryId: string|null, field: object, onClose: () => void, onReload: () => void, onCleared: (count: number) => void }} props
 */
export function ClearFieldDrawer({ categoryId, field, onClose, onReload, onCleared }) {
  const [version, setVersion] = useState(0)
  const preview = usePagedQuery((page, signal) => previewFieldClear(categoryId, field.id, { page }, signal), ['clear-preview', categoryId, field.id], version)
  const [typed, setTyped] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const gone = goneReason(preview.error)
  const total = preview.data?.total
  const ready = Boolean(preview.data) && !preview.loading && !preview.error && typed.trim() === field.label

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting || !ready) return
    setSubmitting(true)
    setError(null)
    try {
      const { clearedCount } = await clearField(categoryId, field.id)
      onCleared(clearedCount)
    } catch (failure) {
      // A lost connection can hide that it worked, so what is left is loaded again.
      setError(failure)
      setSubmitting(false)
      setVersion((current) => current + 1)
    }
  }

  const columns = [
    {
      key: 'employee',
      header: 'Employee',
      render: (row) => <PersonCell name={row.name} code={row.code} />,
    },
    {
      key: 'value',
      header: 'Value to be removed',
      render: (row) =>
        row.valueEmployee ? (
          <PersonCell name={row.valueEmployee.name} code={row.valueEmployee.code} />
        ) : (
          valueLines(field, row.value).map((line, index) => (
            <span key={index} className="block [overflow-wrap:anywhere]">
              {line}
            </span>
          ))
        ),
    },
  ]

  return (
    <Drawer
      title={`Clear ${field.label}`}
      description={`Permanently remove this ${fieldTypeLabel(field.type, field.kind).toLowerCase()} field and all its values.`}
      submitLabel={total > 0 ? `Clear ${total} ${total === 1 ? 'value' : 'values'}` : 'Clear field'}
      submitVariant="danger"
      submitDisabled={!ready}
      submitting={submitting}
      onClose={onClose}
      onSubmit={handleSubmit}
      error={!gone && error && (error.message || "The field couldn't be cleared. Try again.")}
    >
      {gone ? (
        <p role="alert" className="text-sm text-ink-body">
          {gone}{' '}
          <button type="button" className="font-semibold text-primary hover:underline" onClick={onReload}>
            Reload the list
          </button>
        </p>
      ) : (
        <>
          <div className="mb-[18px] rounded-md border border-error-soft bg-error-soft/50 p-3 text-[13px] text-ink-body">
            <p className="flex items-center gap-2 font-semibold text-error-strong">
              <TriangleAlert aria-hidden="true" size={16} className="shrink-0" />
              This can&apos;t be undone
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {total === 0 && <li>No values are stored in this field.</li>}
              {total > 0 && <li>{`The value is removed from ${countRows(total, categoryId)}. ${categoryId ? 'Archived records are' : 'Employees who are no longer active are'} included.`}</li>}
              <li>{field.type === 'FILE_UPLOAD' ? 'The files are deleted for good. No copy is kept.' : 'A copy of the removed values stays in the audit log.'}</li>
              <li>The field can&apos;t be restored. Its slot becomes free for a new field.</li>
            </ul>
          </div>
          <h3 className="mb-2 text-[13px] font-semibold text-ink-body">Values that will be removed</h3>
          <PagedTable
            caption={`Values of ${field.label}`}
            query={preview}
            columns={columns}
            noun={['value', 'values']}
            empty={<EmptyState title="No values" description="Nothing is stored in this field." />}
          />
          <div className="mt-[18px]">
            <Input
              label={`Type "${field.label}" to confirm`}
              required
              value={typed}
              autoComplete="off"
              spellCheck={false}
              disabled={submitting}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        </>
      )}
    </Drawer>
  )
}
