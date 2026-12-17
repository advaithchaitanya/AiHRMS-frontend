/**
 * Purpose: Home company card (V4.1 .brand-card): the tenant's banner and logo, or neutral placeholders, the
 * real tenant name and the Edit branding action (disabled, with the reason, while branding isn't loaded).
 */
import { Pencil } from 'lucide-react'
import { useId } from 'react'
import { Button } from '../../../shared/ui/buttons/Button.jsx'
import { BannerImage, LogoImage } from '../../branding/BrandImages.jsx'

/**
 * @param {{ tenantName: string, branding?: { logoUrl: string|null, bannerUrl: string|null },
 *           editDisabledReason?: string, onRetry?: () => void, onEdit: () => void }} props
 *   onRetry: given when loading the branding failed
 */
export function CompanyIdentity({ tenantName, branding, editDisabledReason, onRetry, onEdit }) {
  const reasonId = useId()

  return (
    <section aria-label="Company" className="overflow-hidden rounded-[10px] border border-line bg-surface">
      <div className="relative h-[130px] overflow-hidden bg-banner sm:h-[175px] lg:h-(--banner-height)">
        <BannerImage url={branding?.bannerUrl} />
      </div>
      <div className="relative flex flex-wrap items-center gap-2.5 px-[13px] pb-4 sm:flex-nowrap sm:gap-5 sm:px-[25px] sm:pb-6">
        <div className="-mt-5 grid size-[68px] shrink-0 place-items-center overflow-hidden rounded-[14px] border border-line bg-surface shadow-logo sm:-mt-[35px] sm:size-24">
          <LogoImage url={branding?.logoUrl} alt={`${tenantName} logo`} />
        </div>
        <div className="min-w-0 flex-1 pt-2.5 sm:pt-[17px]">
          <h1 className="mb-[3px] text-xl font-bold tracking-[-0.7px] text-ink [overflow-wrap:anywhere] sm:text-[27px]">{tenantName}</h1>
          <p className="text-[13px] text-ink-2">Your organization workspace</p>
        </div>
        <div className="flex w-full flex-col items-start gap-1 sm:w-auto sm:items-end sm:pt-[17px]">
          <Button size="sm" icon={Pencil} onClick={onEdit} disabled={Boolean(editDisabledReason)} aria-describedby={editDisabledReason ? reasonId : undefined}>
            Edit branding
          </Button>
          {editDisabledReason && (
            <p id={reasonId} className="max-w-56 text-xs text-ink-2 sm:text-right">
              {editDisabledReason}
              {onRetry && (
                <>
                  {' '}
                  <button type="button" className="font-semibold text-primary hover:underline" onClick={onRetry}>
                    Try again
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
