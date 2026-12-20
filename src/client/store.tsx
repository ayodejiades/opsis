import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { api } from './api'
import { authTransition, netTransition, type AuthState, type NetState } from './machines'
import { DEFAULT_SETTINGS, type Answer, type Settings } from '../shared/types'

export type Message = { id: number; role: 'you' | 'bot'; text: string; answer?: Answer; lang?: string }

type MeResponse = { user: { name: string; demo: boolean } | null; settings: Settings | null }

type Ctx = {
  auth: AuthState
  dispatchAuth: (e: Parameters<typeof authTransition>[1]) => void
  net: NetState
  settings: Settings
  setSettings: (patch: Partial<Settings>) => void
  ready: boolean
  messages: Message[]
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>
  toast: (text: string) => void
  adopt: (r: MeResponse) => void
}

const KEY = 'opsis.settings'
export function loadSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function applySettings(s: Settings): void {
  const r = document.documentElement
  r.dataset.size = String(s.textSize)
  r.dataset.contrast = String(s.contrast)
  r.dataset.motion = s.reduceMotion ? 'reduce' : 'normal'
}

const AppCtx = createContext<Ctx | null>(null)
export const useApp = (): Ctx => {
  const c = useContext(AppCtx)
  if (!c) throw new Error('Missing provider')
  return c
}

export function Provider({ children }: { children: ReactNode }) {
  const [auth, dispatchAuth] = useReducer(authTransition, { tag: 'signedOut' } as AuthState)
  const [net, dispatchNet] = useReducer(netTransition, (navigator.onLine ? { tag: 'online' } : { tag: 'offline' }) as NetState)
  const [settings, setSettingsState] = useState<Settings>(loadSettings)
  const [ready, setReady] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [toastText, setToastText] = useState<string | null>(null)
  const timer = useRef<number>(0)
  const signedIn = auth.tag === 'signedIn'

  useEffect(() => {
    const on = () => dispatchNet({ tag: 'wentOnline' })
    const off = () => dispatchNet({ tag: 'wentOffline' })
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const adopt = useCallback((r: MeResponse) => {
    if (r.user && r.settings) {
      dispatchAuth({ tag: 'restored', name: r.user.name, demo: r.user.demo })
      setSettingsState(r.settings)
      localStorage.setItem(KEY, JSON.stringify(r.settings))
    }
  }, [])

  useEffect(() => {
    void api<MeResponse>('/api/me').then((r) => {
      if (r.ok) adopt(r.data)
      setReady(true)
    })
  }, [adopt])

  useEffect(() => {
    applySettings(settings)
    document.documentElement.lang = 'en'
  }, [settings])

  const setSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettingsState((prev) => {
        const next = { ...prev, ...patch }
        localStorage.setItem(KEY, JSON.stringify(next))
        if (signedIn) void api('/api/settings', 'PUT', next)
        return next
      })
    },
    [signedIn],
  )

  const toast = useCallback((t: string) => {
    setToastText(t)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToastText(null), 3500)
  }, [])

  const value = useMemo(() => ({ auth, dispatchAuth, net, settings, setSettings, ready, messages, setMessages, toast, adopt }), [auth, net, settings, setSettings, ready, messages, toast, adopt])
  return (
    <AppCtx.Provider value={value}>
      {children}
      <div role="status" aria-live="polite">{toastText ? <div className="toast">{toastText}</div> : null}</div>
    </AppCtx.Provider>
  )
}
