/**
 * Purpose: Time-of-day greeting with the administrator's first name, falling back to a plain
 * greeting when the name is missing.
 */
function partOfDay(date) {
  const hour = date.getHours()
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  return 'evening'
}

export function WelcomeGreeting({ firstName }) {
  const greeting = `Good ${partOfDay(new Date())}`
  const name = firstName?.trim()

  return (
    <section className="mt-[35px] mb-[29px]">
      <h2 className="mb-[7px] text-2xl leading-tight font-bold tracking-[-0.7px] text-ink [overflow-wrap:anywhere] sm:text-[30px]">
        {name ? `${greeting}, ${name}.` : `${greeting}.`}
      </h2>
      <p className="text-sm text-ink-2">Welcome to your workspace. Manage your organization and its people in one place.</p>
    </section>
  )
}
