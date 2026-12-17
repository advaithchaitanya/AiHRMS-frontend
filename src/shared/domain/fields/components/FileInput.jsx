/**
 * Purpose: Chooses the files of a field: adds, replaces and removes. Nothing is sent until the form is
 * saved. A stored file that would go is shown until then, with a warning, as it is deleted for good.
 */
import { Undo2, Upload, X } from 'lucide-react'
import { useRef } from 'react'
import { useObjectUrl } from '../../../hooks/useObjectUrl.js'
import { Button } from '../../../ui/buttons/Button.jsx'
import { IconButton } from '../../../ui/buttons/IconButton.jsx'
import { FormField } from '../../../ui/inputs/FormField.jsx'
import { acceptOf, fileLimits, fileProblem, isPhoto, limitsText } from '../utils/fileRules.js'
import { FileRow } from './FileRow.jsx'

function NewFile({ file, photo, onRemove }) {
  const url = useObjectUrl(photo ? file : null)
  return (
    <FileRow name={file.name} size={file.size} photoUrl={url}>
      <IconButton icon={X} size={16} label={`Remove ${file.name}`} onClick={onRemove} />
    </FileRow>
  )
}

/**
 * @param {{ field: object, value: (File | object)[], initialValue: object[], onChange: (value: (File | object)[]) => void, error?: string }} props
 *   initialValue: the stored files. value: those that stay, then the new ones. Taking back the replacement of
 *   a single file keeps the stored one.
 */
export function FileInput({ field, value, initialValue, onChange, error }) {
  const inputRef = useRef(null)
  const multiple = fileLimits(field).mode === 'MULTI'
  const photo = isPhoto(field)
  const added = value.filter((file) => file instanceof File)
  const isKept = (file) => value.includes(file)
  const choose = multiple ? 'Add files' : value.length ? 'Replace file' : 'Choose file'

  function handlePick(event) {
    const picked = [...event.target.files]
    event.target.value = '' // so the same file can be chosen again
    if (picked.length) onChange(multiple ? [...value, ...picked] : picked)
  }

  function keep(file) {
    onChange(multiple ? [...initialValue.filter((stored) => stored === file || isKept(stored)), ...added] : [file])
  }

  return (
    <FormField label={field.label} help={limitsText(field)} error={error ?? fileProblem(field, value)}>
      {({ id, describedBy, invalid }) => (
        <>
          {initialValue.length + added.length > 0 && (
            <ul className="mb-2 flex flex-col gap-1.5">
              {initialValue.map((file) =>
                isKept(file) ? (
                  <FileRow key={file.id} name={file.name} size={file.size} photoUrl={file.url}>
                    <IconButton icon={X} size={16} label={`Remove ${file.name}`} onClick={() => onChange(value.filter((item) => item !== file))} />
                  </FileRow>
                ) : (
                  <FileRow key={file.id} name={file.name} size={file.size} photoUrl={file.url} note="Will be deleted for good when you save.">
                    <IconButton icon={Undo2} size={16} label={`Keep ${file.name}`} onClick={() => keep(file)} />
                  </FileRow>
                ),
              )}
              {added.map((file, index) => (
                <NewFile key={`${file.name}-${file.lastModified}-${index}`} file={file} photo={photo} onRemove={() => onChange(multiple ? value.filter((item) => item !== file) : initialValue)} />
              ))}
            </ul>
          )}
          <input ref={inputRef} type="file" hidden multiple={multiple} accept={acceptOf(fileLimits(field).allowedTypes)} onChange={handlePick} />
          <Button id={id} size="sm" icon={Upload} aria-label={`${choose}: ${field.label}`} aria-invalid={invalid || undefined} aria-describedby={describedBy} onClick={() => inputRef.current.click()}>
            {choose}
          </Button>
        </>
      )}
    </FormField>
  )
}
