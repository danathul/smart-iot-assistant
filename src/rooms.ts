export const rooms = [
  { id: 'living', name: 'Living room', x: 12, y: 12, w: 350, h: 215, temp: 24.5, humidity: 48 },
  { id: 'kitchen', name: 'Kitchen', x: 378, y: 12, w: 225, h: 215, temp: 25.1, humidity: 52 },
  { id: 'dining', name: 'Dining room', x: 619, y: 12, w: 269, h: 215, temp: 23.9, humidity: 46 },
  { id: 'bedroom', name: 'Bedroom', x: 12, y: 270, w: 253, h: 174, temp: 23.6, humidity: 47 },
  { id: 'office', name: 'Office', x: 281, y: 270, w: 204, h: 174, temp: 24.2, humidity: 43 },
  { id: 'bathroom', name: 'Bathroom', x: 501, y: 270, w: 165, h: 174, temp: 24.7, humidity: 62 },
  { id: 'entry', name: 'Entryway', x: 682, y: 270, w: 206, h: 174, temp: 23.8, humidity: 45 },
] as const

export type RoomId = typeof rooms[number]['id']
export type Fan = 'Low' | 'Medium' | 'High'
export type RoomCommand = Partial<{ light: boolean; cooling: boolean; target: number; fan: Fan }>
export type ClimatePoint = { actual: number; target: number; timestamp: string }
export type RoomState = Required<RoomCommand> & {
  actual: number
  humidity: number
  power: number
  timestamp: string
  history: ClimatePoint[]
}
export type RoomStates = Record<RoomId, RoomState>

export interface RoomsAdapter {
  subscribe(next: (state: RoomStates) => void, error: (error: unknown) => void): () => void
  update(id: RoomId, command: RoomCommand): Promise<void>
}

export const roomImage = (id: RoomId) => './rooms/' + id + '.jpg'

export function createDemoRooms(): RoomsAdapter {
  const initialTime = Date.now()
  let state = Object.fromEntries(rooms.map((room, i) => {
    const light = i < 3
    const cooling = i === 0
    const target = 22
    const timestamp = new Date(initialTime).toISOString()
    return [room.id, { light, cooling, target, fan: 'Medium', actual: room.temp, humidity: room.humidity,
      power: 12 + (light ? 26 : 0) + (cooling ? 310 : 0), timestamp,
      history: Array.from({ length: 12 }, (_, j) => ({
        actual: Number((room.temp + (11 - j) * .035).toFixed(2)), target,
        timestamp: new Date(initialTime - (11 - j) * 2500).toISOString(),
      })),
    }]
  })) as RoomStates
  const listeners = new Set<(state: RoomStates) => void>()
  let timer: ReturnType<typeof setInterval> | undefined
  function emit() { listeners.forEach(next => next(state)) }
  function tick() {
    const timestamp = new Date().toISOString()
    const next = { ...state }
    for (const room of rooms) {
      const old = state[room.id]
      const destination = old.cooling ? Math.min(old.target, room.temp) : room.temp
      const factor = old.cooling ? { Low: .085, Medium: .13, High: .2 }[old.fan] : .075
      const actual = Number((old.actual + (destination - old.actual) * factor).toFixed(2))
      next[room.id] = { ...old, actual, timestamp, history: [...old.history.slice(-28), { actual, target: old.target, timestamp }] }
    }
    state = next
    emit()
  }
  return {
    subscribe(next) {
      listeners.add(next)
      next(state)
      timer ??= setInterval(tick, 2500)
      return () => {
        listeners.delete(next)
        if (!listeners.size && timer) { clearInterval(timer); timer = undefined }
      }
    },
    async update(id, command) {
      if (command.target !== undefined && (!Number.isFinite(command.target) || command.target < 16 || command.target > 30)) {
        throw new Error('Target temperature must be between 16 and 30 °C.')
      }
      const room = { ...state[id], ...command }
      room.power = 12 + (room.light ? 26 : 0) + (room.cooling ? { Low: 240, Medium: 310, High: 390 }[room.fan] : 0)
      state = { ...state, [id]: room }
      emit()
    },
  }
}
