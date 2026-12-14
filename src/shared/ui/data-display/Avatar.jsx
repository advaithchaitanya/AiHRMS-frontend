/**
 * Purpose: Round avatar that shows a real photo when a URL is given and the person's initials
 * otherwise, falling back to initials if the image fails to load.
 */
import { UserRound } from 'lucide-react'
import { useState } from 'react'
import { cx } from '../../utils/cx.js'

const SIZES = {
  sm: 'size-[26px] text-[10px]',
  md: 'size-[34px] text-xs',
  lg: 'size-[50px] text-[17px]',
  xl: 'size-[78px] text-[25px]',
}

/** @param {{ initials?: string, photoUrl?: string, name?: string, size?: keyof SIZES }} props */
export function Avatar({ initials, photoUrl, name, size = 'md', className }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const showPhoto = photoUrl && failedUrl !== photoUrl

  return (
    <span
      className={cx(
        'grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-soft font-bold text-primary-hover',
        SIZES[size],
        className,
      )}
      title={name}
      aria-hidden={name ? undefined : 'true'}
      role={name ? 'img' : undefined}
      aria-label={name}
    >
      {showPhoto ? (
        <img src={photoUrl} alt="" className="size-full object-cover" onError={() => setFailedUrl(photoUrl)} />
      ) : initials ? (
        initials
      ) : (
        <UserRound aria-hidden="true" className="size-1/2" />
      )}
    </span>
  )
}
