/**
 * Purpose: Edit branding drawer: adds, replaces and removes the company's logo and banner, with a preview of
 * the result. Sends only what changed. If the save fails, the chosen images stay in the form.
 */
import { useState } from 'react'
import { SaveError } from '../../modules/core/components/SaveError.jsx'
import { isStale } from '../../shared/api/apiError.js'
import { FileInput } from '../../shared/domain/fields/components/FileInput.jsx'
import { fileProblem, IMAGE_LIMITS } from '../../shared/domain/fields/utils/fileRules.js'
import { useFocusInvalid } from '../../shared/hooks/useFocusInvalid.js'
import { useObjectUrl } from '../../shared/hooks/useObjectUrl.js'
import { Drawer } from '../../shared/ui/overlays/Drawer.jsx'
import { BannerImage, LogoImage } from './BrandImages.jsx'
import { saveBranding } from './branding.api.js'

const FIELDS = [
  { id: 'logo', label: 'Logo', fileUploadConfig: IMAGE_LIMITS },
  { id: 'banner', label: 'Banner', fileUploadConfig: IMAGE_LIMITS },
]

// Not `url`, which the file list shows as a person's round photo: the preview shows these.
const stored = (id, imageUrl) => (imageUrl ? [{ id, name: `Current ${id}`, imageUrl }] : [])

/** The address of what will be shown after saving: the chosen file, the stored image or nothing. */
function useImageUrl([image]) {
  const newUrl = useObjectUrl(image instanceof File ? image : null)
  return image instanceof File ? newUrl : image?.imageUrl
}

/** @param {{ branding: object, tenantName: string, onClose: () => void, onReload: () => void, onSaved: () => void }} props */
export function EditBrandingDrawer({ branding, tenantName, onClose, onReload, onSaved }) {
  // As it was when the drawer opened.
  const [start] = useState(() => ({ revision: branding.revision, values: { logo: stored('logo', branding.logoUrl), banner: stored('banner', branding.bannerUrl) } }))
  const [values, setValues] = useState(start.values)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const bodyRef = useFocusInvalid(formError)
  const logoUrl = useImageUrl(values.logo)
  const bannerUrl = useImageUrl(values.banner)

  const changes = Object.fromEntries(FIELDS.filter(({ id }) => values[id][0] !== start.values[id][0]).map(({ id }) => [id, values[id][0] ?? null]))
  const dirty = Object.keys(changes).length > 0

  function change(id, value) {
    setValues((current) => ({ ...current, [id]: value }))
    setErrors((current) => ({ ...current, [id]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    if (!dirty) {
      onClose()
      return
    }
    setErrors({})
    setFormError(null)
    if (FIELDS.some((field) => fileProblem(field, values[field.id]))) {
      setFormError({ message: 'Check the marked fields.' })
      return
    }
    setSubmitting(true)
    try {
      await saveBranding(start.revision, changes)
      onSaved()
    } catch (error) {
      setErrors(error?.fieldErrors ?? {})
      setFormError(error)
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title="Edit branding"
      description="Your company's logo and banner, as shown on Home. Replacing or removing an image deletes the old one for good."
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={dirty}
      error={formError && <SaveError error={formError} stale={isStale(formError)} what="the branding" onReload={onReload} />}
    >
      <div ref={bodyRef}>
        <p className="mb-1.5 text-[13px] font-semibold text-ink-body">Preview</p>
        <div className="mb-[18px] overflow-hidden rounded-[10px] border border-line">
          <div className="relative h-20 overflow-hidden bg-banner">
            <BannerImage url={bannerUrl} />
          </div>
          <div className="relative flex items-center gap-3 px-3.5 pb-3.5">
            <div className="-mt-4 grid size-16 shrink-0 place-items-center overflow-hidden rounded-[14px] border border-line bg-surface shadow-logo">
              <LogoImage url={logoUrl} alt="Logo preview" />
            </div>
            <p className="min-w-0 pt-2 text-sm font-bold text-ink [overflow-wrap:anywhere]">{tenantName}</p>
          </div>
        </div>
        {FIELDS.map((field) => (
          <FileInput key={field.id} field={field} value={values[field.id]} initialValue={start.values[field.id]} onChange={(value) => change(field.id, value)} error={errors[field.id]} />
        ))}
        <p className="text-xs text-ink-2">A square logo and a wide banner look best, such as 512 × 512 and 1600 × 400 pixels. The banner's edges can be cut off to fit the screen.</p>
      </div>
    </Drawer>
  )
}
