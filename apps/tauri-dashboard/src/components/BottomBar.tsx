import { THROUGHPUT_BARS } from '../data/mock'
import type { KernelStats } from '../types/events'

interface Props {
  kernel: KernelStats
  module: string
  busHistory?: number[]
}

const F = "'JetBrains Mono','Fira Code',monospace"

function ThroughputBars({ bars }: { bars: number[] }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 36 }}>
      {bars.map((v, i) => (
        <div
          key={i}
          style={{
            width: 6,
            height: `${v * 100}%`,
            background: `rgba(168,85,247,${0.4 + v * 0.6})`,
            borderRadius: 2,
            transition: 'height 0.3s',
          }}
        />
      ))}
    </div>
  )
}

function CircularProgress({ pct, color }: { pct: number; color: string }) {
  const r = 22
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  return (
    <svg width={56} height={56} viewBox="0 0 56 56">
      <circle cx={28} cy={28} r={r} fill="none" stroke="rgba(30,40,80,0.8)" strokeWidth={4} />
      <circle
        cx={28} cy={28} r={r}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform="rotate(-90 28 28)"
        style={{ filter: `drop-shadow(0 0 4px ${color})` }}
      />
      <text x={28} y={32} textAnchor="middle" fill={color} fontSize={10} fontFamily={F} fontWeight={700}>
        {pct}%
      </text>
    </svg>
  )
}

export default function BottomBar({ kernel, module: mod, busHistory }: Props) {
  const bars = busHistory ?? THROUGHPUT_BARS
  return (
    <div style={bar}>
      {/* Throughput */}
      <div style={card}>
        <div style={cardTitle}>BUS THROUGHPUT</div>
        <ThroughputBars bars={bars} />
        <div style={cardSub}>{kernel.bus} events / sec</div>
      </div>

      {/* Active module */}
      <div style={card}>
        <div style={cardTitle}>ACTIVE MODULE</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
          <span style={{ ...bigLabel, color: '#e2e8f0' }}>{mod}</span>
          <span style={{ fontFamily: F, fontSize: '0.62rem', color: '#475569' }}>v1.2.0</span>
          <span style={runBadge}>RUNNING</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.3rem' }}>
          <span style={{ fontFamily: F, fontSize: '0.62rem', color: '#64748b' }}>{kernel.bus} ev/s</span>
          <div style={progTrack}>
            <div style={{ ...progFill, width: '98%' }} />
          </div>
          <span style={{ fontFamily: F, fontSize: '0.62rem', color: '#94a3b8' }}>98%</span>
        </div>
      </div>

      {/* Chain health */}
      <div style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: '1rem' }}>
        <CircularProgress pct={100} color="#22c55e" />
        <div>
          <div style={cardTitle}>CHAIN HEALTH</div>
          <div style={{ fontFamily: F, fontSize: '0.65rem', color: '#64748b', lineHeight: 1.6 }}>
            All events sealed<br />Integrity intact
          </div>
        </div>
      </div>
    </div>
  )
}

const bar: React.CSSProperties = {
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 340, // leave room for event details
  display: 'flex',
  gap: '0.75rem',
  padding: '0.6rem 0.75rem',
  background: 'rgba(4,4,14,0.75)',
  borderTop: '1px solid rgba(30,40,80,0.6)',
  backdropFilter: 'blur(10px)',
  pointerEvents: 'none',
}

const card: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: '0.3rem',
  padding: '0.5rem 0.75rem',
  background: 'rgba(8,8,22,0.7)',
  border: '1px solid rgba(30,40,80,0.7)',
  borderRadius: 7,
}

const cardTitle: React.CSSProperties = {
  fontFamily: "'JetBrains Mono','Fira Code',monospace",
  fontSize: '0.55rem',
  fontWeight: 700,
  letterSpacing: '0.18em',
  color: '#00d4ff',
  textTransform: 'uppercase',
}

const cardSub: React.CSSProperties = {
  fontFamily: "'JetBrains Mono','Fira Code',monospace",
  fontSize: '0.6rem',
  color: '#64748b',
  marginTop: '0.1rem',
}

const bigLabel: React.CSSProperties = {
  fontFamily: "'JetBrains Mono','Fira Code',monospace",
  fontSize: '0.8rem',
  fontWeight: 600,
}

const runBadge: React.CSSProperties = {
  fontFamily: "'JetBrains Mono','Fira Code',monospace",
  fontSize: '0.5rem',
  fontWeight: 700,
  letterSpacing: '0.1em',
  background: 'rgba(34,197,94,0.15)',
  border: '1px solid rgba(34,197,94,0.4)',
  color: '#22c55e',
  padding: '0.1rem 0.35rem',
  borderRadius: 3,
}

const progTrack: React.CSSProperties = {
  flex: 1,
  height: 4,
  background: 'rgba(0,212,255,0.1)',
  borderRadius: 99,
  overflow: 'hidden',
}

const progFill: React.CSSProperties = {
  height: '100%',
  background: 'linear-gradient(90deg,#0ea5e9,#22d3ee)',
  borderRadius: 99,
}
