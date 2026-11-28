import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/inter'
import './theme.css'
import './mist.css'
import './home.css'
import { services } from './services'
import type { SensorAlert, Snapshot } from './model'
import { Alerts, Analytics, Assistant, Dashboard, Simulator } from './views'
import { Badge, Brand, Icon, Notice } from './ui'
import { ConnectedHome, SystemSettings } from './home'
import { useAlertSound } from './alert-sound'
import { rooms } from './rooms'

const routes = {
  overview: ['Overview', 'Home', 'HomeIcon1', 'Home Overview', 'Live readings and safety status for your home.'],
  rooms: ['Rooms', 'Rooms', 'HomeIcon2', 'Rooms', 'Explore the floor plan and control each room.'],
  analytics: ['Analytics', 'Trends', 'ChartIcon', 'Sensor Analytics', 'Explore historical readings and trends.'],
  assistant: ['Assistant', 'Help', 'SparkIcon', 'Home Assistant', 'Ask about your home and current readings.'],
  alerts: ['Alerts', 'Alerts', 'BellIcon', 'Alerts Center', 'Review sensor alerts by severity and time.'],
  simulator: ['Simulator', 'Sim', 'SlidersIcon', 'Simulator', 'Switch scenarios to preview changes in home status.'],
  settings: ['Settings', 'Settings', 'SlidersIcon', 'System Settings', 'Manage your home dashboard preferences.'],
} as const
type Route = keyof typeof routes
const routeKeys = Object.keys(routes) as Route[]
function routeFromHash(): Route {
  const route = location.hash.slice(1).split('/')[0]
  return routeKeys.find(key => key === route) ?? 'overview'
}

function roomFromHash() {
  const [, id] = location.hash.split('/')
  return rooms.find(room => room.id === id)?.id
}

function useTelemetry() {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [alerts, setAlerts] = useState<SensorAlert[]>()
  const [readError, setReadError] = useState(false)
  const [alertError, setAlertError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  useEffect(() => {
    let active = true
    let receivedLive = false
    const nextReading = (value: Snapshot) => { if (active) { setSnapshot(value); setReadError(false) } }
    const failReading = () => { if (active) setReadError(true) }
    services.telemetry.getSensorReadings().then(value => {
      if (!receivedLive) nextReading(value)
    }, () => { if (!receivedLive) failReading() })
    const stopRead = services.telemetry.subscribeToReadings(value => {
      receivedLive = true; nextReading(value)
    }, failReading)
    const stopAlerts = services.telemetry.subscribeToAlerts(value => {
      if (active) { setAlerts(value); setAlertError(false) }
    }, () => { if (active) setAlertError(true) })
    return () => { active = false; stopRead(); stopAlerts() }
  }, [retryCount])
  function retry() { setReadError(false); setAlertError(false); setRetryCount(count => count + 1) }
  return { snapshot, alerts, readError, alertError, retry }
}

function App() {
  const [route, setRoute] = useState(routeFromHash)
  const [linkedRoom, setLinkedRoom] = useState(roomFromHash)
  const [online, setOnline] = useState(navigator.onLine)
  const { snapshot, alerts, readError, alertError, retry } = useTelemetry()
  const alarm = useAlertSound(alerts, route === 'rooms')
  const [name,, , title, subtitle] = routes[route]
  const [showCount, setShowCount] = useState(() => localStorage.getItem('senseora-notifications') !== 'off')
  useEffect(() => {
    const navigate = () => { setRoute(routeFromHash()); setLinkedRoom(roomFromHash()); window.scrollTo(0, 0) }
    const syncNetwork = () => setOnline(navigator.onLine)
    const syncPreferences = () => setShowCount(localStorage.getItem('senseora-notifications') !== 'off')
    window.addEventListener('hashchange', navigate)
    window.addEventListener('online', syncNetwork)
    window.addEventListener('offline', syncNetwork)
    window.addEventListener('senseora-preferences', syncPreferences)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('online', syncNetwork)
      window.removeEventListener('offline', syncNetwork)
      window.removeEventListener('senseora-preferences', syncPreferences)
    }
  }, [])
  useEffect(() => { document.title = title + ' | SENSEORA' }, [title])
  return <div className="shell">
    <header className="mobile-head"><Brand /><Badge>{services.demoTelemetry ? 'DEMO' : 'LIVE'}</Badge></header>
    <aside className="sidebar">
      <Brand /><p className="eyebrow workspace-label">Workspace</p>
      <section className="panel environment"><Badge>{services.demoTelemetry ? 'Simulation' : 'Connected'}</Badge><p className="muted">{services.demoTelemetry ? 'Demo sensor network' : 'Live sensor network'}</p></section>
    </aside>
    <nav className="nav" aria-label="Workspace">{routeKeys.map(key => {
      const [desktop, mobile, icon] = routes[key]
      return <a key={key} href={'#' + key} aria-current={route === key ? 'page' : undefined}>
        <Icon name={icon} mobile /><span className="nav-desktop">{desktop}</span><span className="nav-mobile">{mobile}</span>
        {key === 'alerts' && showCount && !!alerts?.length && <span className="nav-count" aria-hidden="true">{alerts.length}</span>}
      </a>
    })}</nav>
    <main className="main" id="workspace">
      <div className="breadcrumb"><span>Workspace&nbsp; / &nbsp;{name}</span><Badge>{services.demoTelemetry ? 'DEMO DATA' : 'LIVE DATA'}</Badge></div>
      <div className="page-heading"><h1>{title}</h1><p className="muted">{route === 'assistant' && !services.demoTelemetry ? 'Ask about your home and current sensor data.' : subtitle}</p></div>
      {!online && <Notice>{services.demoTelemetry ? 'Offline · simulation is available on this device.' : snapshot ? 'Offline · showing the last available readings.' : 'Offline · readings are unavailable.'}</Notice>}
      {readError && <Notice error retry={retry}>{snapshot ? 'Sensor connection interrupted. Showing the last available readings.' : 'Unable to connect to the sensors.'}</Notice>}
      {route === 'overview' && (snapshot ? <Dashboard snapshot={snapshot} /> : !readError && <Notice>Loading sensor readings…</Notice>)}
      {route === 'rooms' && <ConnectedHome key={linkedRoom ?? 'rooms'} initialRoom={linkedRoom} alerts={alerts ?? []} notice={alarm.notice} />}
      {route === 'analytics' && <Analytics snapshot={snapshot} />}
      <div hidden={route !== 'assistant'}><Assistant snapshot={snapshot} online={online} /></div>
      {route === 'alerts' && <>
        {alertError && <Notice error retry={retry}>Unable to refresh alerts.</Notice>}
        {(!alertError || alerts) && <Alerts alerts={alerts} />}
      </>}
      {route === 'simulator' && (snapshot ? <Simulator snapshot={snapshot} onScenario={scenario => services.telemetry.setScenario(scenario)} /> : !readError && <Notice>Loading simulator…</Notice>)}
      {route === 'settings' && <SystemSettings />}
      {(route === 'alerts' || route === 'settings') && <section className="panel padded alert-audio" aria-label="Alert sound settings">
        <h2>Alert sound</h2>
        <p className="muted">{alarm.enabled ? 'Sound is on. Your browser may require a click before it can play.' : 'Sound is muted. Test the sound to turn it back on.'}</p>
        <div className="alert-actions"><button type="button" onClick={() => void alarm.testSound()}>Test alert sound</button>
          {alarm.enabled && <button type="button" onClick={alarm.mute}>Mute alerts</button>}</div>
        {alarm.failed && <p role="status">Sound is unavailable. Alerts still appear on screen.</p>}
      </section>}
    </main>
    {alarm.notice && <aside className={`alert-popover ${alarm.notice.severity.toLowerCase()}`} aria-label="New sensor alert">
      <div role="alert"><strong>{alarm.notice.title}</strong><p>{alarm.notice.reason}</p></div>
      <div className="alert-actions">
        {alarm.notice.roomId && <a className="control primary" href={'#rooms/' + alarm.notice.roomId} onClick={alarm.dismiss}>Open {rooms.find(room => room.id === alarm.notice?.roomId)?.name.toLowerCase()}</a>}
        <a className="control" href="#alerts" onClick={alarm.dismiss}>View alerts</a>
        <button type="button" aria-label="Dismiss alert" onClick={alarm.dismiss}>×</button></div>
    </aside>}
  </div>
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><MotionConfig reducedMotion="user"><App /></MotionConfig></StrictMode>,
)


