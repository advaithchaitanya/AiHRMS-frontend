/**
 * Purpose: What may be uploaded (docs/API_CONTRACT.md §10.3): the file types, the limits of each field
 * and of one request. The backend checks the same again, and the content too.
 */
import { formatFileSize } from '../../../utils/formatFileSize.js'

const MB = 1024 * 1024
export const REQUEST_MAX_BYTES = 20 * MB
export const REQUEST_MAX_FILES = 10
const FIELD_MAX_FILES = 10

const EXTENSIONS = { PDF: ['.pdf'], JPEG: ['.jpg', '.jpeg'], PNG: ['.png'] }
/** The limits of the photo, the company logo and the banner. */
export const IMAGE_LIMITS = { mode: 'SINGLE', allowedTypes: ['JPEG', 'PNG'], maxFileSizeBytes: 5 * MB, maxTotalSizeBytes: 5 * MB }

/** The photo is the only standard file field, and the configuration has no settings for it. */
export const isPhoto = (field) => field.kind === 'standard' && field.type === 'FILE_UPLOAD'

export const fileLimits = (field) => field.fileUploadConfig ?? IMAGE_LIMITS

/** The `accept` of a file input. */
export const acceptOf = (types) => types.flatMap((type) => EXTENSIONS[type] ?? []).join(',')

/** @param {string[]} words  ['PDF', 'JPEG', 'PNG'] → "PDF, JPEG or PNG" */
const either = (words) => words.join(', ').replace(/, ([^,]+)$/, ' or $1')

/** A field's limits in words, e.g. "PDF or PNG, up to 5 MB each. At most 10 files, 20 MB in total." */
export function limitsText(field) {
  const { mode, allowedTypes, maxFileSizeBytes, maxTotalSizeBytes } = fileLimits(field)
  const each = `${either(allowedTypes)}, up to ${formatFileSize(maxFileSizeBytes)}`
  return mode === 'MULTI' ? `${each} each. At most ${FIELD_MAX_FILES} files, ${formatFileSize(maxTotalSizeBytes)} in total.` : `${each}.`
}

const sizeOf = (files) => files.reduce((total, file) => total + (file.size ?? 0), 0)

/**
 * What is wrong with the files of a field, or undefined.
 * @param {(File | { id: string, size: number })[]} files  new files, and stored ones that stay
 */
export function fileProblem(field, files) {
  const added = files.filter((file) => file instanceof File)
  if (added.length === 0) return undefined
  const { allowedTypes, maxFileSizeBytes, maxTotalSizeBytes } = fileLimits(field)
  const extensions = allowedTypes.flatMap((type) => EXTENSIONS[type] ?? [])
  for (const file of added) {
    if (!extensions.some((extension) => file.name.toLowerCase().endsWith(extension))) return `“${file.name}” isn't a ${either(allowedTypes)} file.`
    if (file.size === 0) return `“${file.name}” is empty.`
    if (file.size > maxFileSizeBytes) return `“${file.name}” is larger than ${formatFileSize(maxFileSizeBytes)}.`
  }
  if (files.length > FIELD_MAX_FILES) return `Choose at most ${FIELD_MAX_FILES} files. There are ${files.length}.`
  if (sizeOf(files) > maxTotalSizeBytes) return `These files are larger than ${formatFileSize(maxTotalSizeBytes)} in total.`
  return undefined
}

/**
 * Why the new files of all fields can't be sent in one save, or undefined.
 * @param {{ [key: string]: unknown }} values  what is sent: a file, or a list that can hold some, by field
 */
export function uploadProblem(values) {
  const files = Object.values(values)
    .flat()
    .filter((value) => value instanceof File)
  if (files.length > REQUEST_MAX_FILES) return `At most ${REQUEST_MAX_FILES} new files can be saved at once, and you chose ${files.length}. Remove some, save, then add the rest.`
  if (sizeOf(files) > REQUEST_MAX_BYTES) return `At most ${formatFileSize(REQUEST_MAX_BYTES)} of new files can be saved at once. Remove some, save, then add the rest.`
  return undefined
}
