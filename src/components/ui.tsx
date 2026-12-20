import type { ButtonHTMLAttributes, ReactNode } from 'react'

export const field =
  'min-h-12 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink'

const base = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 font-semibold cursor-pointer'
const looks = {
  gold: 'bg-gold text-on-gold hover:bg-gold-hover',
  navy: 'on-primary bg-primary text-white hover:bg-primary-hover',
  quiet: 'border border-line-strong bg-surface text-primary hover:border-primary',
}

export function Button({ look = 'quiet', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof looks }) {
  return <button type="button" className={`${base} ${looks[look]} ${className}`} {...rest} />
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-card border border-line bg-surface p-5 sm:p-6 ${className}`}>{children}</section>
)

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1 block font-semibold">{label}</span>
    {children}
  </label>
)
