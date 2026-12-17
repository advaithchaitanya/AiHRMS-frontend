/**
 * Purpose: File upload settings in the field editor (V4.1): single or multiple files, the accepted
 * formats and the size limits in MB. The values belong to the parent form; this only edits them.
 */
import { useId } from 'react'
import { FILE_FORMATS, FILE_SIZE_LIMITS_MB } from '../fieldConfiguration.api.js'
import { Input } from '../../../../shared/ui/inputs/Input.jsx'
import { Select } from '../../../../shared/ui/inputs/Select.jsx'

const MODE_OPTIONS = [
  { value: 'SINGLE', label: 'Single file' },
  { value: 'MULTI', label: 'Multiple files' },
]

const toNumber = (text) => (text.trim() === '' ? NaN : Number(text))
const shown = (value) => (Number.isFinite(value) ? String(value) : '')

/**
 * @param {{ value: { mode: 'SINGLE'|'MULTI', allowedTypes: string[], maxFileSizeMb: number, maxTotalSizeMb: number },
 *           errors?: { allowedTypes?: string, maxFileSizeMb?: string, maxTotalSizeMb?: string },
 *           disabled?: boolean, onChange: (next: object) => void }} props
 */
export function FileUploadSettings({ value, errors = {}, disabled = false, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch })
  const formatsHelpId = `${useId()}-formats-error`

  return (
    <>
      <Select label="Upload type" value={value.mode} options={MODE_OPTIONS} disabled={disabled} onChange={(event) => set({ mode: event.target.value })} />

      <fieldset className="mb-[18px]" aria-describedby={errors.allowedTypes ? formatsHelpId : undefined} disabled={disabled}>
        <legend className="mb-1.5 text-[13px] font-semibold text-ink-body">
          Allowed file types
          <span aria-hidden="true" className="text-error-strong">
            {' '}
            *
          </span>
        </legend>
        <div className="flex flex-wrap items-center gap-4">
          {FILE_FORMATS.map((format) => (
            <label key={format} className="flex items-center gap-1.5 text-sm text-ink-body">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={value.allowedTypes.includes(format)}
                onChange={(event) =>
                  set({ allowedTypes: event.target.checked ? [...value.allowedTypes, format] : value.allowedTypes.filter((type) => type !== format) })
                }
              />
              {format}
            </label>
          ))}
        </div>
        {errors.allowedTypes && (
          <p id={formatsHelpId} className="mt-1.5 text-[13px] text-error-strong">
            {errors.allowedTypes}
          </p>
        )}
      </fieldset>

      <div className="grid grid-cols-2 gap-2.5">
        <Input
          label="Max file size (MB)"
          required
          type="number"
          min={1}
          max={FILE_SIZE_LIMITS_MB.file}
          step={1}
          inputMode="numeric"
          disabled={disabled}
          help={disabled ? undefined : `1 to ${FILE_SIZE_LIMITS_MB.file}`}
          value={shown(value.maxFileSizeMb)}
          error={errors.maxFileSizeMb}
          onChange={(event) => set({ maxFileSizeMb: toNumber(event.target.value) })}
        />
        {value.mode === 'MULTI' && (
          <Input
            label="Max total size (MB)"
            required
            type="number"
            min={1}
            max={FILE_SIZE_LIMITS_MB.total}
            step={1}
            inputMode="numeric"
            disabled={disabled}
            help={disabled ? undefined : `1 to ${FILE_SIZE_LIMITS_MB.total}, for all files together`}
            value={shown(value.maxTotalSizeMb)}
            error={errors.maxTotalSizeMb}
            onChange={(event) => set({ maxTotalSizeMb: toNumber(event.target.value) })}
          />
        )}
      </div>
    </>
  )
}
