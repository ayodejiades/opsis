import type { ReactNode } from 'react'
import { navigate } from './router'
import type { Chip } from '../shared/types'

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill="currentColor" />
      <path d="M8 32c7-12 15-18 24-18s17 6 24 18c-7 12-15 18-24 18S15 44 8 32Z" fill="none" stroke="var(--canvas)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M32 24v4M32 32v4M32 40v4" stroke="var(--lamp)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export function Link({ to, children, className, ...rest }: { to: string; children: ReactNode; className?: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return (
    <a
      href={to}
      className={className}
      {...rest}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        navigate(to)
      }}
    >
      {children}
    </a>
  )
}

export function Icon({ name }: { name: 'ask' | 'trips' | 'report' | 'settings' | 'mic' | 'speaker' | 'stop' | 'save' }) {
  const p: Record<string, ReactNode> = {
    ask: <path d="M4 5h16v11H9l-5 4V5Z" />,
    trips: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
    report: <><path d="M5 21V4" /><path d="M5 5h13l-2 4 2 4H5" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
    mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
    speaker: <><path d="M4 9h4l5-4v14l-5-4H4V9Z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></>,
    stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
    save: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
  }
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {p[name]}
    </svg>
  )
}

export function Chips({ chips }: { chips: Chip[] }) {
  if (!chips.length) return null
  return (
    <section aria-label="Where this comes from">
      <ul className="chips">
        {chips.map((c) => (
          <li key={c.id} className={`chip${c.id.startsWith('unknown') ? ' unknown' : ''}`}>
            <b>{c.label}</b>
            <span>{c.source}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
