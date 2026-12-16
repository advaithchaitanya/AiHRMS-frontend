/**
 * Purpose: The stored files of a field, each with View (in the page) and Download.
 */
import { Download, Eye } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../../ui/buttons/IconButton.jsx'
import { getFile, saveFile } from '../fieldFiles.api.js'
import { FileRow } from './FileRow.jsx'
import { FileViewer } from './FileViewer.jsx'

function StoredFile({ file, path }) {
  const [viewing, setViewing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleDownload() {
    setBusy(true)
    setError(null)
    try {
      saveFile(await getFile(path), file.name)
    } catch (failure) {
      setError(failure)
    }
    setBusy(false)
  }

  return (
    <FileRow name={file.name} size={file.sizeBytes} photoUrl={file.url} note={error && (error.status === 404 ? 'This file is no longer here. Reload the page.' : `Couldn't download it. ${error.message}`)}>
      <IconButton icon={Eye} size={16} label={`View ${file.name}`} onClick={() => setViewing(true)} />
      <IconButton icon={Download} size={16} label={busy ? `Downloading ${file.name}…` : `Download ${file.name}`} disabled={busy} onClick={handleDownload} />
      {viewing && <FileViewer name={file.name} path={path} onClose={() => setViewing(false)} />}
    </FileRow>
  )
}

/** @param {{ files: object[], pathOf: (file: object) => string }} props  pathOf: a file's path below the API base */
export function FieldFiles({ files, pathOf }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {files.map((file) => (
        <StoredFile key={file.id} file={file} path={pathOf(file)} />
      ))}
    </ul>
  )
}
