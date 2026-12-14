/**
 * Purpose: Live preview of how a field being configured will look to whoever fills it in (V4.1
 * "Live field preview"). It reflects the draft label, type, active options and file settings;
 * nothing typed or picked here is saved or uploaded.
 */
import { FileUp } from 'lucide-react'
import { controlClass } from '../../../../shared/ui/inputs/FormField.jsx'

const INPUT_TYPES = { DATE: 'date', DATE_TIME: 'datetime-local', TIME: 'time', EMAIL: 'email', PHONE_NUMBER: 'tel' }
const PLACEHOLDERS = { EMAIL: 'name@company.com', PHONE_NUMBER: 'Phone number' }
const PICK_PROMPTS = { EMPLOYEE: 'Select an employee', DEPARTMENT: 'Select a department', DESIGNATION: 'Select a designation' }
const ACCEPT = { PDF: '.pdf,application/pdf', JPEG: '.jpg,.jpeg,image/jpeg', PNG: '.png,image/png' }

function FilePreview({ title, settings }) {
  const multiple = settings?.mode === 'MULTI'
  const formats = settings?.allowedTypes?.length ? settings.allowedTypes.join(', ') : 'No file types chosen'
  const size = Number.isFinite(settings?.maxFileSizeMb) ? `max ${settings.maxFileSizeMb} MB per file` : 'no size limit set'
  return (
    <div className="rounded-md border border-dashed border-line-strong bg-surface p-4 text-center">
      <FileUp aria-hidden="true" size={24} className="mx-auto text-ink-3" />
      <p className="mt-1.5 text-sm text-ink-body">Choose {multiple ? 'files' : 'a file'}</p>
      <p className="text-xs text-ink-2">
        {formats} · {size}
      </p>
      <input
        type="file"
        aria-label={`${title} (preview)`}
        multiple={multiple}
        accept={(settings?.allowedTypes ?? []).map((type) => ACCEPT[type]).filter(Boolean).join(',') || undefined}
        className="mt-2 w-full text-xs text-ink-2"
      />
    </div>
  )
}

/**
 * @param {{ label: string, type: string, options?: { label: string, isActive: boolean }[],
 *           fileSettings?: { mode: string, allowedTypes: string[], maxFileSizeMb: number } }} props
 */
export function FieldPreview({ label, type, options = [], fileSettings }) {
  const title = label.trim() || 'Field label'
  const active = options.filter((option) => option.isActive && option.label.trim())

  let control
  if (type === 'DROP_DOWN') {
    control = (
      <select aria-label={`${title} (preview)`} className={controlClass(false)} defaultValue="">
        <option value="">Select an option</option>
        {active.map((option, index) => (
          <option key={`${option.label}-${index}`}>{option.label}</option>
        ))}
      </select>
    )
  } else if (type === 'MULTI_SELECT') {
    control = active.length ? (
      <div role="group" aria-label={`${title} (preview)`} className="flex flex-col gap-1.5">
        {active.map((option, index) => (
          <label key={`${option.label}-${index}`} className="flex items-center gap-2 text-sm text-ink-body">
            <input type="checkbox" className="size-4 accent-primary" />
            {option.label}
          </label>
        ))}
      </div>
    ) : (
      <p className="text-xs text-ink-2">Add options to preview them.</p>
    )
  } else if (PICK_PROMPTS[type]) {
    control = (
      <select aria-label={`${title} (preview)`} className={controlClass(false)} defaultValue="">
        <option value="">{PICK_PROMPTS[type]}</option>
      </select>
    )
  } else if (type === 'FILE_UPLOAD') {
    control = <FilePreview title={title} settings={fileSettings} />
  } else {
    control = <input aria-label={`${title} (preview)`} type={INPUT_TYPES[type] ?? 'text'} placeholder={PLACEHOLDERS[type] ?? `Enter ${title.toLowerCase()}`} className={controlClass(false)} />
  }

  return (
    <section aria-label="Live field preview" className="mt-1 rounded-[7px] border border-line bg-canvas p-4">
      <p className="mb-3 text-[11px] font-semibold tracking-[0.5px] text-ink-2">LIVE FIELD PREVIEW</p>
      <p className="mb-1.5 text-[13px] font-semibold text-ink-body [overflow-wrap:anywhere]">{title}</p>
      {control}
    </section>
  )
}
