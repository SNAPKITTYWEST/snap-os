import type { BifrostEvent } from '../types/events'

interface Props { events: BifrostEvent[] }

export default function BifrostChainCard({ events }: Props) {
  const sealed  = events.filter(e => e.sealed).length
  const pending = events.filter(e => !e.sealed).length
  const total   = events.length

  return (
    <div style={card}>
      <div style={header}>
        <span style={icon}>⬡</span>
        <span style={title}>BIFROST CHAIN</span>
        <button style={closeBtn}>✕</button>
      </div>

      <Row label="Total Events"  value={total.toLocaleString()} />
      <Row label="Sealed Events" value={sealed.toLocaleString()} />
      <Row label="Pending"       value={String(pending)} highlight={pending > 0 ? '#f59e0b' : undefined} />

      <div style={integrityRow}>
        <span style={rowLabel}>Integrity</span>
        <span style={{ ...rowValue, color: '#22c55e', fontWeight: 600 }}>100%</span>
      </div>
      <div style={barTrack}>
        <div style={{ ...barFill, width: '100%' }} />
      </div>
    </div>
  )
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
  return (
    <div style={integrityRow}>
      <span style={rowLabel}>{label}</span>
      <span style={{ ...rowValue, color: highlight ?? '#e2e8f0' }}>{value}</span>
    </div>
  )
}

const F = "'JetBrains Mono','Fira Code',monospace"

const card: React.CSSProperties = {
  background: 'rgba(7, 7, 20, 0.88)',
  border: '1px solid rgba(0, 180, 255, 0.2)',
  borderRadius: 8,
  backdropFilter: 'blur(14px)',
  padding: '1rem 1.2rem',
  minWidth: 240,
}

const header: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
  marginBottom: '0.9rem',
  borderBottom: '1px solid rgba(0,180,255,0.12)',
  paddingBottom: '0.6rem',
}

const icon: React.CSSProperties = {
  color: '#00d4ff',
  fontSize: '0.85rem',
}

const title: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.7rem',
  fontWeight: 700,
  letterSpacing: '0.18em',
  color: '#00d4ff',
  flex: 1,
}

const closeBtn: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#334155',
  cursor: 'pointer',
  fontSize: '0.7rem',
  padding: 0,
}

const integrityRow: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '0.25rem 0',
}

const rowLabel: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.68rem',
  color: '#64748b',
}

const rowValue: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.72rem',
  color: '#e2e8f0',
}

const barTrack: React.CSSProperties = {
  marginTop: '0.4rem',
  background: 'rgba(0,180,255,0.1)',
  borderRadius: 99,
  height: 4,
  overflow: 'hidden',
}

const barFill: React.CSSProperties = {
  height: '100%',
  background: 'linear-gradient(90deg, #0ea5e9, #00d4ff)',
  borderRadius: 99,
}
