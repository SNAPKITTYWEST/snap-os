import { useState, useEffect } from 'react'
import type { BifrostEvent, KernelStats } from '../types/events'
import { MOCK_EVENTS, MOCK_KERNEL } from '../data/mock'

interface KernelTick {
  bus: number
  events: number
  bus_history: number[]
}

// Tauri 2 sets __TAURI_INTERNALS__ in the webview context
const IN_TAURI =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

const INIT_BUS = Array.from({ length: 18 }, () => 0.5)

export function useBifrostIpc() {
  const [events, setEvents] = useState<BifrostEvent[]>(MOCK_EVENTS)
  const [kernel, setKernel] = useState<KernelStats>(MOCK_KERNEL)
  const [busHistory, setBusHistory] = useState<number[]>(INIT_BUS)
  const [lastSealedAt, setLastSealedAt] = useState(0)

  useEffect(() => {
    if (!IN_TAURI) return

    let unlisten1: (() => void) | undefined
    let unlisten2: (() => void) | undefined
    let alive = true

    async function setup() {
      const { listen } = await import('@tauri-apps/api/event')
      const { invoke } = await import('@tauri-apps/api/core')
      if (!alive) return

      // Seed with any events already accumulated since app start
      try {
        const initial = await invoke<BifrostEvent[]>('get_events')
        if (initial.length > 0) setEvents(initial)
      } catch {
        // backend not ready yet — mock data stays in place
      }

      unlisten1 = await listen<BifrostEvent>('bifrost-event', ({ payload }) => {
        setEvents(prev => [payload, ...prev].slice(0, 50))
        setLastSealedAt(Date.now())
      })

      unlisten2 = await listen<KernelTick>('kernel-tick', ({ payload }) => {
        setBusHistory(payload.bus_history)
        setKernel(prev => ({
          ...prev,
          bus: payload.bus,
          events: payload.events,
        }))
      })
    }

    setup()

    return () => {
      alive = false
      unlisten1?.()
      unlisten2?.()
    }
  }, [])

  return { events, kernel, busHistory, lastSealedAt }
}
