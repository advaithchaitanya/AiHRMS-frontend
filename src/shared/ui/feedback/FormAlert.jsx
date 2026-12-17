/**
 * Purpose: Error box shown above a form's submit button; renders nothing without a message.
 */
export function FormAlert({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="mb-[18px] rounded-md border border-error-soft bg-error-soft/50 px-3 py-2.5 text-[13px] text-error-strong">
      {children}
    </p>
  )
}
