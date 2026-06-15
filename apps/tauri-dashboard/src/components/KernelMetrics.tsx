import type { KernelStats } from '../types/events'
import { CPU_SPARK, RAM_SPARK, BUS_SPARK } from '../data/mock'

interface Props { kernel: KernelStats }

const F = "'JetBrains Mono','Fira Code',monospace"

function Sparkline({ data, color, w = 110, h = 28 }: { data: number[]; color: string; w?: number; h?: number }) {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((v - min) / range) * h * 0.9 - 2
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={w} height={h} style={{ display: 'block' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
      <polyline
        points={`0,${h} ${pts} ${w},${h}`}
        fill={`${color}18`}
        stroke="none"
      />
    </svg>
  )
}

function MetricRow({ label, spark, color, value }: { label: string; spark: number[]; color: string; value: string }) {
  return (
    <div style={row}>
      <span style={lbl}>{label}</span>
      <Sparkline data={spark} color={color} />
      <span style={{ ...val, color }}>{value}</span>
    </div>
  )
}

export default function KernelMetrics({ kernel }: Props) {
  return (
    <div style={card}>
      <div style={title}>KERNEL METRICS</div>
      <MetricRow label="CPU" spark={CPU_SPARK} color="#22c55e" value={`${kernel.cpu}%`} />
      <MetricRow label="RAM" spark={RAM_SPARK} color="#a855f7" value={`${kernel.ram}%`} />
      <MetricRow label="BUS" spark={BUS_SPARK} color="#f472b6" value={`${kernel.bus} ev/s`} />
    </div>
  )
}

const card: React.CSSProperties = {
  background: 'rgba(7, 7, 20, 0.88)',
  border: '1px solid rgba(30, 40, 80, 0.9)',
  borderRadius: 8,
  backdropFilter: 'blur(14px)',
  padding: '0.85rem 1.1rem',
  minWidth: 260,
}

const title: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.6rem',
  fontWeight: 700,
  letterSpacing: '0.2em',
  color: '#475569',
  textTransform: 'uppercase',
  marginBottom: '0.6rem',
}

const row: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.6rem',
  paddingBottom: '0.4rem',
}

const lbl: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.65rem',
  color: '#64748b',
  width: '2.2rem',
  letterSpacing: '0.08em',
}

const val: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.65rem',
  fontWeight: 600,
  minWidth: '4rem',
  textAlign: 'right',
}
