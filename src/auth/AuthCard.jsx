/**
 * Purpose: The V4.1 login card: product mark, title and one line of text above the form.
 */
import { Layers } from 'lucide-react'

/** @param {{ title: string, description: string, children: import('react').ReactNode }} props */
export function AuthCard({ title, description, children }) {
  return (
    <section className="w-full max-w-[420px] animate-appear rounded-xl border border-line bg-surface p-6 sm:p-9">
      <div className="flex items-center gap-3">
        <span className="grid size-[34px] place-items-center rounded-[7px] bg-primary text-white">
          <Layers aria-hidden="true" size={22} />
        </span>
        <strong className="text-xl tracking-[-0.5px] text-ink">HRMS</strong>
      </div>
      <h1 className="mt-6 mb-[7px] text-[27px] leading-tight font-bold tracking-[-0.7px] text-ink">{title}</h1>
      <p className="text-[13px] text-ink-2">{description}</p>
      {children}
    </section>
  )
}
