/**
 * Purpose: Employee profile header (V4.1): avatar, full name, code · designation · department, office
 * email, reporting manager, the Profile/Table view switch and a disabled Export action with its
 * reason (export is deferred).
 */
import { Download, LayoutList, Table2 } from 'lucide-react'
import { EmployeeReferenceCard } from '../../../../shared/domain/employee/components/EmployeeReferenceCard.jsx'
import { Button } from '../../../../shared/ui/buttons/Button.jsx'
import { Avatar } from '../../../../shared/ui/data-display/Avatar.jsx'
import { cx } from '../../../../shared/utils/cx.js'
import { formatPersonName, getInitials } from '../../../../shared/utils/getInitials.js'
import { employeeProfilePath } from '../../paths.js'

const VIEWS = [
  { value: 'profile', label: 'Profile view', icon: LayoutList },
  { value: 'table', label: 'Table view', icon: Table2 },
]

/** @param {{ profile: object, view: 'profile'|'table', onViewChange: (view: 'profile'|'table') => void }} props */
export function EmployeeProfileHeader({ profile, view, onViewChange }) {
  const meta = [profile.code, profile.designation?.name, profile.department?.name].filter(Boolean)

  return (
    <section aria-label="Employee summary" className="flex flex-wrap items-start gap-4 rounded-[10px] border border-line bg-surface p-4 sm:p-[22px]">
      <Avatar initials={getInitials(profile.firstName, profile.lastName)} photoUrl={profile.photoUrl} size="xl" />
      <div className="min-w-0 flex-1 basis-56">
        <h1 className="text-2xl font-bold tracking-tight text-ink [overflow-wrap:anywhere]">{formatPersonName(profile)}</h1>
        <p className="mt-1 text-[13px] text-ink-2">{meta.join(' · ')}</p>
        {profile.email && <p className="mt-0.5 text-[13px] text-ink-body [overflow-wrap:anywhere]">{profile.email}</p>}
        {profile.manager && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-ink-2">
            Reports to
            <EmployeeReferenceCard person={profile.manager} to={employeeProfilePath(profile.manager.id)} />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <div role="group" aria-label="Profile layout" className="inline-flex rounded-lg border border-line bg-canvas p-[3px]">
          {VIEWS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => onViewChange(value)}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors duration-150',
                view === value ? 'bg-surface text-primary-hover shadow-sm' : 'text-ink-2 hover:text-ink',
              )}
            >
              <Icon aria-hidden="true" size={15} />
              {label}
            </button>
          ))}
        </div>
        <Button icon={Download} disabled title="Export isn't available in this version.">
          Export
        </Button>
      </div>
    </section>
  )
}
