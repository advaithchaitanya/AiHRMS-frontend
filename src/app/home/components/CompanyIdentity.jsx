/**
 * Purpose: Home company card (V4.1 .brand-card): the tenant's banner and logo when branding exists,
 * a neutral placeholder banner and building icon otherwise, the real tenant name and the Edit
 * branding action (disabled, with the reason, until branding can be saved).
 */
import { Building2, Pencil } from 'lucide-react'
import { useId } from 'react'
import { Button } from '../../../shared/ui/buttons/Button.jsx'

/**
 * @param {{ tenantName: string, branding?: { logoUrl: string|null, bannerUrl: string|null },
 *           editDisabledReason?: string, onEdit?: () => void }} props
 */
export function CompanyIdentity({ tenantName, branding, editDisabledReason, onEdit }) {
  const reasonId = useId()

  return (
    <section aria-label="Company" className="overflow-hidden rounded-[10px] border border-line bg-surface">
      <div className="relative h-[130px] overflow-hidden bg-banner sm:h-[175px] lg:h-(--banner-height)">
        {branding?.bannerUrl ? (
          <img src={branding.bannerUrl} alt="" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="absolute inset-y-0 right-0 w-[49%] bg-primary-soft [clip-path:polygon(42%_0,100%_0,100%_100%,0_100%)]" />
        )}
      </div>
      <div className="relative flex flex-wrap items-center gap-2.5 px-[13px] pb-4 sm:flex-nowrap sm:gap-5 sm:px-[25px] sm:pb-6">
        <div className="-mt-5 grid size-[68px] shrink-0 place-items-center overflow-hidden rounded-[14px] border border-line bg-surface shadow-logo sm:-mt-[35px] sm:size-24">
          {branding?.logoUrl ? (
            <img src={branding.logoUrl} alt={`${tenantName} logo`} className="size-full object-contain p-2" />
          ) : (
            <span className="grid size-11 place-items-center rounded-[9px] bg-primary text-white sm:size-[60px]">
              <Building2 aria-hidden="true" className="size-6 sm:size-[35px]" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 pt-2.5 sm:pt-[17px]">
          <h1 className="mb-[3px] text-xl font-bold tracking-[-0.7px] text-ink [overflow-wrap:anywhere] sm:text-[27px]">{tenantName}</h1>
          <p className="text-[13px] text-ink-2">Your organization workspace</p>
        </div>
        <div className="flex flex-col items-start gap-1 pt-2.5 sm:items-end sm:pt-[17px]">
          <Button size="sm" icon={Pencil} onClick={onEdit} disabled={Boolean(editDisabledReason)} aria-describedby={editDisabledReason ? reasonId : undefined}>
            Edit branding
          </Button>
          {editDisabledReason && (
            <p id={reasonId} className="max-w-56 text-xs text-ink-2 sm:text-right">
              {editDisabledReason}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
