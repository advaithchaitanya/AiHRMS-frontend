/**
 * Purpose: Shows one stored image or PDF in a dialog, with a button to download it. Only the types the
 * backend stores are shown; a browser without a PDF viewer offers the download only.
 */
import { Download } from 'lucide-react'
import { useApiQuery } from '../../../hooks/useApiQuery.js'
import { useObjectUrl } from '../../../hooks/useObjectUrl.js'
import { Button } from '../../../ui/buttons/Button.jsx'
import { ErrorState } from '../../../ui/feedback/ErrorState.jsx'
import { LoadingSpinner } from '../../../ui/feedback/LoadingSpinner.jsx'
import { Modal } from '../../../ui/overlays/Modal.jsx'
import { getFile, saveFile } from '../fieldFiles.api.js'

/** @param {{ name: string, path: string, onClose: () => void }} props */
export function FileViewer({ name, path, onClose }) {
  const { data: blob, error, reload } = useApiQuery((signal) => getFile(path, signal), [path])
  const url = useObjectUrl(blob ?? null)

  let content
  if (error) content = <ErrorState error={error} onRetry={reload} />
  else if (!url) content = <LoadingSpinner label="Loading the file…" />
  else if (['image/jpeg', 'image/png'].includes(blob.type)) content = <img src={url} alt={name} className="mx-auto max-h-[70vh] max-w-full rounded-md" />
  else if (blob.type === 'application/pdf' && navigator.pdfViewerEnabled) content = <iframe src={url} title={name} className="h-[70vh] w-full rounded-md border border-line" />
  else content = <p className="py-8 text-center text-[13px] text-ink-2">This browser can&apos;t show the file here. Download it to open it.</p>

  return (
    <Modal title={name} onClose={onClose} className="sm:max-w-4xl [&>h2]:[overflow-wrap:anywhere]">
      <div className="my-4">{content}</div>
      <div className="flex justify-end gap-2.5">
        <Button icon={Download} disabled={!blob || Boolean(error)} onClick={() => saveFile(blob, name)}>
          Download
        </Button>
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  )
}
