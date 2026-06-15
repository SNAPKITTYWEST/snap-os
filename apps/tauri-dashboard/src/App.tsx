import { useState } from 'react'
import Sidebar from './components/Sidebar'
import BifrostScene from './components/scene/BifrostScene'
import BifrostChainCard from './components/BifrostChainCard'
import GreetingsCard from './components/GreetingsCard'
import KernelMetrics from './components/KernelMetrics'
import EventDetails from './components/EventDetails'
import ControlsOverlay from './components/ControlsOverlay'
import BottomBar from './components/BottomBar'
import { useBifrostIpc } from './hooks/useBifrostIpc'
import type { BifrostEvent, NavPage } from './types/events'
import styles from './App.module.css'

export default function App() {
  const [page, setPage]               = useState<NavPage>('cockpit')
  const [detailsOpen, setDetailsOpen] = useState(true)

  const { events, kernel, busHistory, lastSealedAt } = useBifrostIpc()

  const [selectedEvent, setSelectedEvent] = useState<BifrostEvent>(events[0])

  function handleSelectEvent(id: number) {
    const ev = events.find(e => e.id === id)
    if (ev) { setSelectedEvent(ev); setDetailsOpen(true) }
  }

  // Keep selectedEvent in sync when live data updates the same id
  const liveSelected = events.find(e => e.id === selectedEvent?.id) ?? selectedEvent

  return (
    <div className={styles.root}>
      {/* ── Title bar ──────────────────────────────────────────────────────── */}
      <div className={styles.titleBar} data-tauri-drag-region>
        <div className={styles.trafficLights}>
          <span className={`${styles.traffic} ${styles.red}`}    />
          <span className={`${styles.traffic} ${styles.yellow}`} />
          <span className={`${styles.traffic} ${styles.green}`}  />
        </div>
        <div className={styles.titleBarCenter}>SNAP-OS</div>
        <div className={styles.titleBarRight}>
          <span className={styles.kernelDot} />
          <span className={styles.kernelText}>KERNEL ONLINE</span>
          <div className={styles.winControls}>
            <button className={styles.winBtn}>─</button>
            <button className={styles.winBtn}>□</button>
            <button className={`${styles.winBtn} ${styles.winClose}`}>✕</button>
          </div>
        </div>
      </div>

      {/* ── Body ───────────────────────────────────────────────────────────── */}
      <div className={styles.body}>
        <Sidebar page={page} onNavigate={setPage} kernel={kernel} />

        <div className={styles.main}>
          {/* 3D canvas fills the main area */}
          <div className={styles.canvasWrap}>
            <BifrostScene
              events={events}
              selectedId={liveSelected?.id ?? -1}
              onSelectEvent={handleSelectEvent}
              lastSealedAt={lastSealedAt}
            />
          </div>

          {/* Overlay layer — pointer-events: none, children re-enable as needed */}
          <div className={styles.overlays}>
            {/* Top row of cards */}
            <div className={styles.topRow}>
              <BifrostChainCard events={events} />
              <GreetingsCard />
              <KernelMetrics kernel={kernel} />
            </div>

            {/* Camera controls hint */}
            <ControlsOverlay />

            {/* Bottom metrics bar */}
            <BottomBar
              kernel={kernel}
              module={liveSelected?.module ?? 'perception/vision'}
              busHistory={busHistory}
            />

            {/* Event details panel (right side) */}
            {detailsOpen && liveSelected && (
              <EventDetails
                event={liveSelected}
                onClose={() => setDetailsOpen(false)}
              />
            )}

            {/* Re-open button when panel is closed */}
            {!detailsOpen && (
              <button
                className={styles.reopenBtn}
                onClick={() => setDetailsOpen(true)}
              >
                EVENT DETAILS →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
