/**
 * Purpose: Fetches a stored file to view or save it (docs/API_CONTRACT.md §10.3). It goes through the API
 * client, so a missing file or an ended session is an ordinary error and not a broken page.
 */
import { http } from '../../api/httpClient.js'

const PHOTO_EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png' }

/** @param {string} path  below the API base  @returns {Promise<Blob>} */
export const getFile = (path, signal) => http.get(path, { signal, as: 'blob' })

/** Saves a fetched file on the user's computer. The photo has no file name of its own. */
export function saveFile(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name.includes('.') ? name : name + (PHOTO_EXTENSIONS[blob.type] ?? '')
  link.click()
  // The browser reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
