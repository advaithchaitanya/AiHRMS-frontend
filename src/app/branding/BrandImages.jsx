/**
 * Purpose: The company's banner and logo, each with its neutral placeholder when there is none or it can't
 * be shown. They fill the box they are in, so Home and the editor's preview look the same.
 */
import { Building2 } from 'lucide-react'
import { useState } from 'react'

function Picture({ url, alt, className, placeholder }) {
  const [failedUrl, setFailedUrl] = useState(null)
  if (!url || failedUrl === url) return placeholder
  return <img src={url} alt={alt} className={className} onError={() => setFailedUrl(url)} />
}

/** @param {{ url?: string|null }} props */
export function BannerImage({ url }) {
  return (
    <Picture
      url={url}
      alt=""
      className="size-full object-cover"
      placeholder={<span aria-hidden="true" className="absolute inset-y-0 right-0 w-[49%] bg-primary-soft [clip-path:polygon(42%_0,100%_0,100%_100%,0_100%)]" />}
    />
  )
}

/** @param {{ url?: string|null, alt: string }} props */
export function LogoImage({ url, alt }) {
  return (
    <Picture
      url={url}
      alt={alt}
      className="size-full object-contain p-[8%]"
      placeholder={
        <span className="grid size-[64%] place-items-center rounded-[9px] bg-primary text-white">
          <Building2 aria-hidden="true" className="size-[58%]" />
        </span>
      }
    />
  )
}
