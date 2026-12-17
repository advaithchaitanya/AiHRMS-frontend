/**
 * Purpose: One file of a field: an icon (or the photo itself), its name and size, and what can be done
 * with it.
 */
import { FileText } from 'lucide-react'
import { Avatar } from '../../../ui/data-display/Avatar.jsx'
import { formatFileSize } from '../../../utils/formatFileSize.js'

/** @param {{ name: string, size?: number|null, photoUrl?: string|null, note?: string, children?: import('react').ReactNode }} props */
export function FileRow({ name, size, photoUrl, note, children }) {
  return (
    <li className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md border border-line bg-canvas px-3 py-2 text-xs font-normal">
      {photoUrl ? <Avatar photoUrl={photoUrl} size="lg" /> : <FileText aria-hidden="true" size={16} className="shrink-0 text-primary" />}
      <span className="min-w-24 flex-1">
        <span className="font-medium text-ink [overflow-wrap:anywhere]">{name}</span>
        {typeof size === 'number' && <span className="ml-2 whitespace-nowrap text-ink-2">{formatFileSize(size)}</span>}
        {note && <span className="block text-error-strong">{note}</span>}
      </span>
      {children && <span className="flex items-center">{children}</span>}
    </li>
  )
}
