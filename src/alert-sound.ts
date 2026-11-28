import { useEffect, useRef, useState } from 'react'
import type { SensorAlert } from './model'

function playChime(context: AudioContext, critical: boolean) {
  const start = context.currentTime + .02
  const notes = Array.from({ length: 9 }, (_, i) => i % 2 ? (critical ? 1120 : 820) : (critical ? 850 : 630))
  notes.forEach((frequency, i) => {
    const tone = context.createOscillator()
    const volume = context.createGain()
    const time = start + i * .34
    const length = .26
    tone.type = critical ? 'square' : 'triangle'
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(.001, time)
    volume.gain.exponentialRampToValueAtTime(critical ? .32 : .23, time + .018)
    volume.gain.setValueAtTime(critical ? .32 : .23, time + length - .055)
    volume.gain.exponentialRampToValueAtTime(.001, time + length)
    tone.connect(volume).connect(context.destination)
    tone.start(time)
    tone.stop(time + length + .01)
  })
}

export function useAlertSound(alerts: SensorAlert[] | undefined, inRooms: boolean) {
  const audio = useRef<AudioContext | undefined>(undefined)
  const seen = useRef<Set<string> | undefined>(undefined)
  const wasInRooms = useRef(false)
  const pending = useRef<SensorAlert | undefined>(undefined)
  const last = useRef<{ id: string; time: number } | undefined>(undefined)
  const [enabled, setEnabled] = useState(() => localStorage.getItem('senseora-alert-sound') !== 'off')
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<SensorAlert>()

  useEffect(() => {
    if (!inRooms) wasInRooms.current = false
    if (!alerts) return
    const previous = seen.current
    const incoming = previous ? alerts.filter(alert => !previous.has(alert.id) && alert.severity !== 'Info') : []
    seen.current = new Set(alerts.map(alert => alert.id))
    if (pending.current && !alerts.some(alert => alert.id === pending.current?.id && alert.active !== false)) pending.current = undefined
    const enteringRooms = inRooms && !wasInRooms.current
    wasInRooms.current = inRooms
    const candidates = enteringRooms ? [...incoming, ...alerts.filter(alert => alert.active && alert.roomId && alert.severity !== 'Info')] : incoming
    const next = candidates.find(alert => alert.severity === 'Critical') ?? candidates[0]
    if (!next) return
    setNotice(next)
    if (!enabled) return
    if (last.current?.id === next.id && Date.now() - last.current.time < 3000) return
    pending.current = next
    if (audio.current?.state === 'running') {
      playChime(audio.current, next.severity === 'Critical')
      last.current = { id: next.id, time: Date.now() }
      pending.current = undefined
    }
  }, [alerts, enabled, inRooms])

  useEffect(() => {
    if (!enabled) return
    async function unlock() {
      try {
        const context = audio.current ??= new AudioContext()
        if (context.state !== 'running') await context.resume()
        if (audio.current !== context || context.state !== 'running' || !pending.current) return
        const next = pending.current
        pending.current = undefined
        playChime(context, next.severity === 'Critical')
        last.current = { id: next.id, time: Date.now() }
      } catch {
        // A browser can block audio until a supported user interaction.
      }
    }
    document.addEventListener('click', unlock)
    document.addEventListener('keydown', unlock)
    return () => {
      document.removeEventListener('click', unlock)
      document.removeEventListener('keydown', unlock)
    }
  }, [enabled])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(undefined), 12000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  async function testSound() {
    setFailed(false)
    try {
      const context = audio.current ??= new AudioContext()
      await context.resume()
      if (context.state !== 'running') throw new Error('Audio unavailable')
      playChime(context, true)
      localStorage.setItem('senseora-alert-sound', 'on')
      setEnabled(true)
    } catch {
      setFailed(true)
    }
  }

  function mute() {
    localStorage.setItem('senseora-alert-sound', 'off')
    pending.current = undefined
    const context = audio.current
    audio.current = undefined
    if (context) void context.close().catch(() => undefined)
    setEnabled(false)
  }

  return { enabled, failed, notice, testSound, mute, dismiss: () => setNotice(undefined) }
}
