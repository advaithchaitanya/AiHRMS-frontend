/**
 * Purpose: Profile view (V4.1): a sticky section navigation that follows the scroll position and the
 * stacked sections. Field sections use a responsive 1/2/3-column grid (file fields span the full
 * width); collection sections list each record, or show why there is nothing to show.
 */
import { FolderOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FieldValueRenderer } from '../../../../shared/domain/fields/components/FieldValueRenderer.jsx'
import { EmptyState } from '../../../../shared/ui/feedback/EmptyState.jsx'
import { cx } from '../../../../shared/utils/cx.js'
import { employeeProfilePath } from '../../paths.js'
import { employeeFieldValue } from '../utils/resolveProfileSections.js'

const sectionDomId = (id) => `profile-section-${id}`

function FieldGrid({ fields, valueOf }) {
  return (
    <div className="@container">
      <dl className="grid gap-x-6 gap-y-4 @lg:grid-cols-2 @3xl:grid-cols-3">
        {fields.map((field) => (
          <div key={field.id} className={cx('min-w-0', field.type === 'FILE_UPLOAD' && 'col-span-full')}>
            <dt className="mb-1 text-xs font-medium text-ink-2 [overflow-wrap:anywhere]">{field.label}</dt>
            <dd className="text-sm font-medium text-ink">
              <FieldValueRenderer field={field} value={valueOf(field)} employeeLink={employeeProfilePath} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function CollectionBody({ section }) {
  if (section.fields.length === 0) return <EmptyState icon={FolderOpen} title="No fields are configured for this category" description="Add fields in Collection fields to record information here." />
  if (section.records.length === 0) return <EmptyState icon={FolderOpen} title="No records yet" description={`No ${section.title.toLowerCase()} records have been added for this employee.`} />
  return (
    <ol className="flex flex-col gap-3">
      {section.records.map((record, index) => (
        <li key={record.id} className="rounded-lg border border-line-soft bg-canvas p-4">
          <p className="mb-3 text-xs font-semibold text-ink-2">Record {index + 1}</p>
          <FieldGrid fields={section.fields} valueOf={(field) => record.values[field.id]} />
        </li>
      ))}
    </ol>
  )
}

/** @param {{ sections: ReturnType<typeof import('../utils/resolveProfileSections.js').resolveProfileSections>, profile: object }} props */
export function EmployeeProfileView({ sections, profile }) {
  const [active, setActive] = useState(sections[0]?.id)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.dataset.sectionId)
      },
      { rootMargin: '-80px 0px -60% 0px' },
    )
    sections.forEach((section) => {
      const element = document.getElementById(sectionDomId(section.id))
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [sections])

  return (
    <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start">
      <nav aria-label="Profile sections" className="top-[calc(var(--header-height)+16px)] lg:sticky lg:w-52 lg:shrink-0">
        <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {sections.map((section) => (
            <li key={section.id} className="shrink-0">
              <a
                href={`#${sectionDomId(section.id)}`}
                aria-current={active === section.id ? 'location' : undefined}
                className={cx(
                  'block rounded-md px-3 py-2 text-[13px] whitespace-nowrap transition-colors duration-150 lg:whitespace-normal',
                  active === section.id ? 'bg-selected font-semibold text-primary-hover' : 'text-ink-2 hover:bg-surface-hover hover:text-ink',
                )}
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {sections.map((section) => (
          <section
            key={section.id}
            id={sectionDomId(section.id)}
            data-section-id={section.id}
            aria-labelledby={`${sectionDomId(section.id)}-title`}
            className="scroll-mt-[calc(var(--header-height)+16px)] rounded-[10px] border border-line bg-surface p-4 sm:p-[22px]"
          >
            <h2 id={`${sectionDomId(section.id)}-title`} className="mb-4 text-base font-semibold text-ink [overflow-wrap:anywhere]">
              {section.title}
            </h2>
            {section.type === 'fields' ? <FieldGrid fields={section.fields} valueOf={(field) => employeeFieldValue(field, profile)} /> : <CollectionBody section={section} />}
          </section>
        ))}
      </div>
    </div>
  )
}
