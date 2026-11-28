import { useEffect, useId, useRef, useState } from 'react'
import { services } from './services'
import { roomImage, rooms } from './rooms'
import type { ClimatePoint, Fan, RoomCommand, RoomId, RoomState, RoomStates } from './rooms'
import { formatTime } from './model'
import type { SensorAlert } from './model'
import { Badge, Notice, number } from './ui'

type Room = typeof rooms[number]
const fans: Fan[] = ['Low', 'Medium', 'High']

function Furniture({ room }: { room: RoomId }) {
  const wood = '#ae8c66'
  const fabric = '#9bad98'
  switch (room) {
    case 'living': return <>
      <rect x="72" y="44" width="127" height="87" rx="16" fill="#dfdbc7"/>
      <rect x="50" y="31" width="31" height="108" rx="9" fill={fabric}/>
      <rect x="81" y="31" width="89" height="25" rx="8" fill={fabric}/>
      <ellipse cx="136" cy="94" rx="35" ry="19" fill={wood}/>
      <rect x="211" y="56" width="14" height="76" rx="4" fill="#354545"/>
    </>
    case 'kitchen': return <>
      <path d="M31 33H232V57H60V127H31Z" fill={wood}/>
      <rect x="91" y="84" width="120" height="43" rx="7" fill="#e2dfcd"/>
      {[111,152,193].map(x => <circle key={x} cx={x} cy="139" r="9" fill={fabric}/>)}
      <rect x="125" y="39" width="35" height="13" rx="3" fill="#536361"/>
    </>
    case 'dining': return <>
      <rect x="66" y="36" width="142" height="97" rx="16" fill="#dfdbc7"/>
      {[91,135,179].map(x => <g key={x} fill={fabric}><rect x={x-10} y="43" width="20" height="20" rx="5"/><rect x={x-10} y="106" width="20" height="20" rx="5"/></g>)}
      <rect x="75" y="62" width="126" height="45" rx="16" fill={wood}/>
    </>
    case 'bedroom': return <>
      <rect x="79" y="29" width="111" height="107" rx="9" fill={wood}/>
      <rect x="85" y="38" width="99" height="92" rx="7" fill="#dbd7bd"/>
      <rect x="91" y="42" width="41" height="24" rx="5" fill="#f0ede2"/>
      <rect x="137" y="42" width="41" height="24" rx="5" fill="#f0ede2"/>
      <rect x="85" y="73" width="99" height="56" rx="7" fill={fabric}/>
      <rect x="51" y="40" width="21" height="25" rx="4" fill={wood}/>
      <rect x="197" y="40" width="21" height="25" rx="4" fill={wood}/>
    </>
    case 'office': return <>
      <rect x="76" y="37" width="128" height="38" rx="7" fill={wood}/>
      <rect x="120" y="44" width="42" height="13" rx="3" fill="#354545"/>
      <rect x="125" y="80" width="34" height="31" rx="11" fill={fabric}/>
      <rect x="42" y="41" width="21" height="89" rx="4" fill="#9a7f63"/>
    </>
    case 'bathroom': return <>
      <rect x="42" y="32" width="81" height="98" rx="6" fill="#c9d6d2" stroke="#829d99" strokeWidth="3"/>
      <rect x="160" y="32" width="66" height="26" rx="5" fill="#e7eae2"/>
      <ellipse cx="191" cy="86" rx="16" ry="21" fill="#f3f3ed"/>
    </>
    case 'entry': return <>
      <rect x="82" y="35" width="107" height="93" rx="10" fill="#d6d2b3"/>
      <rect x="203" y="44" width="25" height="72" rx="5" fill={wood}/>
      <circle cx="53" cy="61" r="16" fill="#65896c"/>
      <path d="M100 134H167" stroke="#536361" strokeWidth="7" strokeLinecap="round"/>
    </>
  }
}

function FloorPlan({ state, selected, select, incidents }: { state: RoomStates; selected?: RoomId; select: (id: RoomId) => void; incidents: Map<RoomId, SensorAlert> }) {
  const id = useId()
  return <div className="floor-scroll"><svg className="floor-svg" viewBox="0 0 900 456" role="group" aria-label="Interactive floor plan">
    <defs>
      <linearGradient id={id+'floor'} x2="0" y2="1"><stop stopColor="#bdbbb0"/><stop offset="1" stopColor="#8c9188"/></linearGradient>
      <radialGradient id={id+'light'}><stop stopColor="#fff4ab" stopOpacity=".79"/><stop offset="1" stopColor="#ffda80" stopOpacity=".09"/></radialGradient>
      <filter id={id+'depth'} x="-15%" y="-15%" width="130%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#162a26" floodOpacity=".36"/></filter>
      <pattern id={id+'grain'} width="20" height="9" patternUnits="userSpaceOnUse"><path d="M0 0H20 M5 0V9" stroke="#755a45" strokeOpacity=".13"/></pattern>
    </defs>
    <rect width="900" height="456" fill="#c6ccc4" rx="18"/>
    <path d="M16 248H884" stroke="#e8eadf" strokeWidth="31" strokeLinecap="round"/>
    <text x="450" y="254" textAnchor="middle" className="floor-passage">HALL</text>
    {rooms.map(room => {
      const light = state[room.id].light
      const incident = incidents.has(room.id)
      return <g key={room.id} className="floor-room" transform={`translate(${room.x} ${room.y})`}
        role="button" tabIndex={0} aria-label={room.name + ', light ' + (light ? 'on' : 'off') + (incident ? ', active alert' : '')} aria-pressed={selected === room.id} data-incident={incident}
        onClick={() => select(room.id)} onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(room.id) }
        }}>
        <rect className="floor-outline" x="2" y="2" width={room.w-4} height={room.h-4} rx="12" fill={`url(#${id}floor)`} stroke="#f5f4ec" strokeWidth="6" filter={`url(#${id}depth)`}/>
        <rect x="7" y="7" width={room.w-14} height={room.h-14} rx="8" fill={`url(#${id}grain)`}/>
        <g transform={`scale(${room.w/270} ${room.h/174})`} filter={`url(#${id}depth)`}><Furniture room={room.id}/></g>
        <rect className={`room-glow ${light ? 'lit' : ''}`} x="6" y="6" width={room.w-12} height={room.h-12} rx="8" fill={`url(#${id}light)`}/>
        {incident && <rect className="room-alert-pulse" x="6" y="6" width={room.w-12} height={room.h-12} rx="8" fill="#df3d43" pointerEvents="none"/>}
        <rect x="12" y={room.h-42} width={room.w-24} height="29" rx="8" fill={incident ? '#8f2029' : '#17342d'} fillOpacity=".96"/>
        <circle cx="28" cy={room.h-27} r="4" fill={incident ? '#ffe4de' : light ? '#ffdf86' : '#aebdb7'}/>
        <text x="40" y={room.h-21} className="floor-label">{room.name}</text>
      </g>
    })}
  </svg></div>
}

function RoomCard({ room, state, open, alert }: { room: Room; state: RoomState; open: () => void; alert?: SensorAlert }) {
  const attention = state.actual >= 30 || state.humidity >= 65
  return <button className="panel room-card" onClick={open} aria-label={'Open ' + room.name + (alert ? ', active alert' : '')} data-incident={!!alert}>
    <span className="room-photo" data-light={state.light}><img src={roomImage(room.id)} alt="" loading="lazy" /><span className={state.light ? 'photo-status on' : 'photo-status'}>{state.light ? 'Light on' : 'Light off'}</span></span>
    <span className="room-body">
      <span className="room-name"><strong>{room.name}</strong><Badge tone={alert ? 'danger' : attention ? 'warning' : 'safe'}>{alert ? 'Active alert' : attention ? 'Check room' : 'Normal'}</Badge></span>
      <span className="room-readings"><span><b>{number(state.actual)}°</b> Current</span><span><b>{number(state.humidity)}%</b> Humidity</span><span><b>{number(state.power)} W</b> Energy</span></span>
      <span className="room-foot">A/C {state.cooling ? 'on' : 'off'} <span>Target {state.target} °C</span></span>
    </span>
  </button>
}

function ClimateChart({ history }: { history: ClimatePoint[] }) {
  if (!history.length) return <p className="muted">Waiting for temperature history…</p>
  const values = history.flatMap(point => [point.actual, point.target])
  const min = Math.floor(Math.min(...values)) - 1
  const max = Math.ceil(Math.max(...values)) + 1
  const y = (value: number) => 76 - 63 * (value-min)/(max-min)
  const path = (key: 'actual' | 'target') => history.map((point, i) => (i ? 'L' : 'M') + (i * 208 / Math.max(1, history.length - 1) + 28) + ' ' + y(point[key])).join(' ')
  return <figure className="climate-chart">
    <svg viewBox="0 0 245 84" role="img" aria-label="Actual and target temperature over time">
      {[min, (min+max)/2, max].map(mark => <g key={mark}><path d={`M28 ${y(mark)}H236`} stroke="#dce5e1"/><text x="0" y={y(mark)+3} fontSize="8" fill="#526560">{number(mark)}°</text></g>)}
      <path d={path('target')} stroke="#a46a24" strokeWidth="2" strokeDasharray="4 3" fill="none"/>
      <path d={path('actual')} stroke="#2f7a73" strokeWidth="2.5" fill="none"/>
    </svg>
    <figcaption><span>Actual</span><span>Target</span></figcaption>
  </figure>
}

function RoomControls({ room, state, close, alert }: { room: Room; state: RoomState; close: () => void; alert?: SensorAlert }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  async function update(command: RoomCommand) {
    if (pending) return
    setPending(true); setError(false)
    try { await services.rooms.update(room.id, command) } catch { setError(true) } finally { setPending(false) }
  }
  const controls = <>
      {error && <Notice error>Could not update the room. Try again.</Notice>}
      <div className="control-row"><strong>Lighting</strong><button role="switch" aria-label="Lighting" aria-checked={state.light} disabled={pending} onClick={() => void update({ light: !state.light })}>{state.light ? 'On' : 'Off'}</button></div>
      <div className="control-row"><strong>Air conditioning</strong><button role="switch" aria-label="Air conditioning" aria-checked={state.cooling} disabled={pending} onClick={() => void update({ cooling: !state.cooling })}>{state.cooling ? 'On' : 'Off'}</button></div>
      <div className="control-row"><strong>Target temperature</strong><span className="target-stepper">
        <button aria-label="Lower target temperature" disabled={pending || state.target <= 16} onClick={() => void update({ target: Math.max(16, state.target-1) })}>−</button>
        <output>{state.target}°C</output>
        <button aria-label="Raise target temperature" disabled={pending || state.target >= 30} onClick={() => void update({ target: Math.min(30, state.target+1) })}>+</button>
      </span></div>
      <label className="control-row"><strong>Fan speed</strong><select value={state.fan} disabled={pending} onChange={event => void update({ fan: event.currentTarget.value as Fan })}>
        {fans.map(fan => <option key={fan}>{fan}</option>)}
      </select></label>
      <div className="climate-current"><div><b>{number(state.actual)}°C</b><span>Actual</span></div><div><b>{state.target}°C</b><span>Target</span></div></div>
      <ClimateChart history={state.history} />
  </>
  return <section className="panel room-controls" aria-label={room.name + ' controls'}>
    <div className="control-photo" data-light={state.light}><img src={roomImage(room.id)} alt={`Interior of the ${room.name.toLowerCase()}`} /><button type="button" onClick={close} aria-label="Close room controls">×</button></div>
    <div className="padded">
      <h2 tabIndex={-1} ref={node => { if (node && !node.closest('[hidden]') && document.activeElement?.closest('.floor-room')) node.focus() }}>{room.name}</h2>
      <p className="muted">Last reading {formatTime(state.timestamp)}</p>
      {alert && <div className="room-incident-note"><strong>{alert.title}</strong><p>{alert.reason}</p></div>}
      <button className="primary enter-room" type="button" onClick={() => dialog.current?.showModal()}>Enter room</button>
      {controls}
    </div>
    <dialog ref={dialog} className="immersive-room" aria-label={room.name + ' simulation'} data-light={state.light}>
      <img className="immersive-scene" src={roomImage(room.id)} alt="" />
      <div className="immersive-light" aria-hidden="true" />
      <div className="immersive-ui">
        <header><div><h2>{room.name}</h2><p>{services.demoRooms ? 'Room simulation' : 'Live room controls'}</p></div>
          <button type="button" onClick={() => dialog.current?.close()}>Back to floor plan</button>
        </header>
        {alert && <div className="immersive-alert" role="alert">{alert.title}</div>}
        <section className="panel immersive-controls" aria-label="Scene controls">{controls}</section>
      </div>
    </dialog>
  </section>
}

export function ConnectedHome({ initialRoom, alerts, notice }: { initialRoom?: RoomId; alerts: SensorAlert[]; notice?: SensorAlert }) {
  const [state, setState] = useState<RoomStates>()
  const [selected, setSelected] = useState(initialRoom)
  const incidents = new Map<RoomId, SensorAlert>()
  for (const alert of alerts) {
    if (alert.roomId && alert.active && alert.severity !== 'Info' && !incidents.has(alert.roomId)) incidents.set(alert.roomId, alert)
  }
  if (notice?.roomId && notice.active === undefined && !incidents.has(notice.roomId)) incidents.set(notice.roomId, notice)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let open = true
    const stop = services.rooms.subscribe(next => { if (open) { setState(next); setError(false) } }, () => { if (open) setError(true) })
    return () => { open = false; stop() }
  }, [retry])
  const loaded = !!state
  useEffect(() => {
    if (!loaded || !initialRoom || !window.matchMedia('(max-width: 1050px)').matches) return
    document.querySelector('.room-controls')?.scrollIntoView({ block: 'nearest' })
  }, [loaded, initialRoom])
  const room = rooms.find(item => item.id === selected)
  function select(id: RoomId) {
    setSelected(id)
    requestAnimationFrame(() => {
      const controls = document.querySelector('.room-controls')
      if (controls && window.matchMedia('(max-width: 1050px)').matches) controls.scrollIntoView({ block: 'nearest' })
    })
  }
  return <div className="connected-home">
    {error && <Notice error retry={() => setRetry(value => value+1)}>Room connection interrupted.</Notice>}
    {incidents.size > 0 && <section className="room-alerts" aria-label="Active room alerts">
      <h2>Rooms that need attention</h2>
      {[...incidents].map(([id, alert]) => {
        const name = rooms.find(item => item.id === id)?.name
        return <div className="room-alert-row" key={id}>
          <p><strong>{name}</strong> <span>· {alert.title}</span></p>
          <button type="button" onClick={() => select(id)}>Inspect {name?.toLowerCase()}</button>
        </div>
      })}
    </section>}
    {!state ? !error && <Notice>Loading rooms…</Notice> : <>
      <div className={`home-layout ${room ? 'room-open' : ''}`}>
        <section className="panel floor-panel">
          <header><div><h2>Home floor plan</h2><p className="muted">Select a room to see and control it.</p></div><Badge tone="safe">{rooms.filter(item => state[item.id].light).length} lights on</Badge></header>
          <FloorPlan state={state} selected={selected} select={select} incidents={incidents}/>
        </section>
        {room && <RoomControls key={room.id} room={room} state={state[room.id]} alert={incidents.get(room.id)} close={() => {
          setSelected(undefined)
          if (initialRoom) location.hash = 'rooms'
        }}/>}
      </div>
      <div className="section-heading"><h2>Rooms</h2><span className="muted">7 rooms</span></div>
      <div className="room-grid">{rooms.map(item => <RoomCard key={item.id} room={item} state={state[item.id]} alert={incidents.get(item.id)} open={() => {
        select(item.id)
        requestAnimationFrame(() => document.querySelector('.room-controls')?.scrollIntoView({ block: 'nearest' }))
      }}/>)}</div>
    </>}
  </div>
}

export function SystemSettings() {
  const [notifications, setNotifications] = useState(() => localStorage.getItem('senseora-notifications') !== 'off')
  return <section className="panel padded system-settings">
    <h2>System preferences</h2>
    <div className="control-row"><span><strong>In-app alert indicator</strong><small className="muted">Show an alert count in the navigation.</small></span>
      <button role="switch" aria-label="In-app alert indicator" aria-checked={notifications} onClick={() => {
        const enabled = !notifications
        setNotifications(enabled)
        localStorage.setItem('senseora-notifications', enabled ? 'on' : 'off')
        window.dispatchEvent(new Event('senseora-preferences'))
      }}>{notifications ? 'On' : 'Off'}</button>
    </div>
    <div className="control-row"><span><strong>Room connection</strong><small className="muted">Lights, climate, and room readings</small></span><Badge>{services.demoRooms ? 'Simulation' : 'Live'}</Badge></div>
  </section>
}
