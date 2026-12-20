import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app.css'
import { Auth } from './Auth'
import { Assistant } from './Assistant'
import { Landing, Footer, Header } from './Landing'
import { BoardPage, NotFound, Privacy, Report, Settings, Trips } from './Pages'
import { parseRoute, usePath, type Route } from './router'
import { Provider, useApp } from './store'
import { Icon, Link, Wordmark } from './ui'

const TITLES: Record<Route['name'], string> = {
  home: 'Opsis: see your Lagos BRT trip before you take it',
  signin: 'Sign in - Opsis',
  signup: 'Create an account - Opsis',
  privacy: 'Privacy - Opsis',
  board: 'Station board - Opsis',
  app: 'Ask Opsis',
  trips: 'Saved trips - Opsis',
  report: 'Report a problem - Opsis',
  settings: 'Settings - Opsis',
  notfound: 'Page not found - Opsis',
}

function Shell({ route, children }: { route: Route; children: React.ReactNode }) {
  const { auth } = useApp()
  const items = [
    { to: '/app', name: 'app', label: 'Ask', icon: 'ask' },
    { to: '/app/trips', name: 'trips', label: 'Trips', icon: 'trips' },
    { to: '/app/report', name: 'report', label: 'Report', icon: 'report' },
    { to: '/app/settings', name: 'settings', label: 'Settings', icon: 'settings' },
  ] as const
  return (
    <div className="has-tabbar">
      <header className="top">
        <div className="wrap">
          <Link to="/" className="logo" aria-label="Opsis, home"><Wordmark /></Link>
          <nav className="nav" aria-label="Main">
            {items.map((i) => <Link key={i.to} to={i.to} aria-current={route.name === i.name ? 'page' : undefined}>{i.label}</Link>)}
          </nav>
          <div className="actions">
            {auth.tag === 'signedIn' ? <span className="muted" style={{ fontWeight: 700 }}>{auth.name}</span> : <Link to="/signin" className="btn btn-quiet btn-small">Sign in</Link>}
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <nav className="tabbar" aria-label="Main">
        {items.map((i) => <Link key={i.to} to={i.to} aria-current={route.name === i.name ? 'page' : undefined}><Icon name={i.icon} />{i.label}</Link>)}
      </nav>
    </div>
  )
}

function Router() {
  const path = usePath()
  const { ready } = useApp()
  const route = parseRoute(path)
  document.title = TITLES[route.name]
  switch (route.name) {
    case 'home': return <Landing />
    case 'signin': return <Auth mode="signin" />
    case 'signup': return <Auth mode="signup" />
    case 'privacy': return <Privacy />
    case 'board': return <BoardPage id={route.id} />
    case 'notfound': return <NotFound />
    case 'app': return <Shell route={route}>{ready ? <Assistant /> : <p className="wrap" role="status" style={{ padding: 24 }}>Loading.</p>}</Shell>
    case 'trips': return <Shell route={route}>{ready ? <Trips /> : null}</Shell>
    case 'report': return <Shell route={route}>{ready ? <Report /> : null}</Shell>
    case 'settings': return <Shell route={route}>{ready ? <Settings /> : null}</Shell>
    default: {
      const x: never = route
      return x
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider>
      <a className="skip" href="#main">Skip to the main content</a>
      <Router />
    </Provider>
  </StrictMode>,
)

if ('serviceWorker' in navigator && location.hostname !== 'localhost') void navigator.serviceWorker.register('/sw.js')
void Footer
void Header
