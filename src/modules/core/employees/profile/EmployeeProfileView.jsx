/**
 * Purpose: Profile view (V4.1): a sticky section navigation that follows the scroll position and the
 * stacked sections: field values in a grid, and the records of each collection category.
 */
import { useEffect, useState } from 'react'
import { cx } from '../../../../shared/utils/cx.js'
import { CollectionRecords } from '../records/CollectionRecords.jsx'
import { employeeFilePath } from '../employees.api.js'
import { employeeFieldValue } from '../utils/resolveProfileSections.js'
import { FieldGrid } from './FieldGrid.jsx'

const sectionDomId = (id) => `profile-section-${id}`

/** @param {{ sections: ReturnType<typeof import('../utils/resolveProfileSections.js').resolveProfileSections>, profile: object, reloading: boolean, onReload: () => void }} props */
export function EmployeeProfileView({ sections, profile, reloading, onReload }) {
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
            {section.type === 'fields' ? (
              <FieldGrid fields={section.fields} valueOf={(field) => employeeFieldValue(field, profile)} filePath={employeeFilePath(profile.id)} />
            ) : (
              <CollectionRecords employeeId={profile.id} section={section} layout="cards" reloading={reloading} onReload={onReload} />
            )}
          </section>
        ))}
      </div>
    </div>
  )
}
