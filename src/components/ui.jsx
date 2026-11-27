import { daysLate, statusOf } from '../lib/format.js'

export const inputCls =
  'w-full min-h-11 rounded-[10px] border border-field bg-white px-3 py-2 text-[15px] text-ink placeholder:text-[#7b86a3] focus:outline-2 focus:outline-brand'
export const btnPrimary =
  'inline-flex min-h-11 items-center justify-center rounded-[10px] bg-brand px-5 py-2.5 font-bold text-white hover:bg-brand-dark disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer'
export const btnGhost =
  'inline-flex min-h-9 items-center justify-center rounded-lg border border-brand px-3 py-1.5 text-[13px] font-semibold text-brand hover:bg-brand-soft cursor-pointer'

export function Card({ className = '', children }) {
  return <section className={`rounded-[14px] border border-line bg-white p-5 sm:p-6 ${className}`}>{children}</section>
}

export function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-mute">
      {label}
      {children}
    </label>
  )
}

export function StatusBadge({ invoice }) {
  const status = statusOf(invoice)
  const styles = {
    paid: 'bg-ok-soft text-ok',
    late: 'bg-late-soft text-late',
    pending: 'bg-warn-soft text-warn',
  }
  const labels = {
    paid: 'Payée',
    late: `En retard · ${daysLate(invoice.due_on)} j`,
    pending: 'À venir',
  }
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}

export function ErrorBox({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-[10px] bg-late-soft px-4 py-3 text-sm font-medium text-late">
      {message}
    </p>
  )
}

export function Notice({ message }) {
  if (!message) return null
  return (
    <p role="status" className="rounded-[10px] bg-brand-soft px-4 py-3 text-sm font-medium text-brand">
      {message}
    </p>
  )
}
