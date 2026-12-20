import { useSyncExternalStore } from 'react'
import { stations } from '../shared/transit'

export type Route =
  | { name: 'home' }
  | { name: 'signin' }
  | { name: 'signup' }
  | { name: 'privacy' }
  | { name: 'board'; id: string }
  | { name: 'app' }
  | { name: 'trips' }
  | { name: 'report' }
  | { name: 'settings' }
  | { name: 'notfound' }

export function parseRoute(path: string): Route {
  const p = path.replace(/\/+$/, '') || '/'
  switch (p) {
    case '/': return { name: 'home' }
    case '/signin': return { name: 'signin' }
    case '/signup': return { name: 'signup' }
    case '/privacy': return { name: 'privacy' }
    case '/app': return { name: 'app' }
    case '/app/trips': return { name: 'trips' }
    case '/app/report': return { name: 'report' }
    case '/app/settings': return { name: 'settings' }
  }
  const m = /^\/stations\/([a-z0-9]+)$/.exec(p)
  if (m && stations.some((s) => s.id === m[1])) return { name: 'board', id: m[1]! }
  return { name: 'notfound' }
}

const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
window.addEventListener('popstate', emit)

export function navigate(path: string, replace = false): void {
  if (replace) history.replaceState(null, '', path)
  else history.pushState(null, '', path)
  window.scrollTo(0, 0)
  emit()
}

const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}
const snapshot = () => location.pathname

export const usePath = (): string => useSyncExternalStore(subscribe, snapshot)
