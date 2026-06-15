const F = "'JetBrains Mono','Fira Code',monospace"

const CONTROLS = [
  { icon: '⊕', key: 'Drag',  label: 'Rotate View' },
  { icon: '⊞', key: 'Scroll',label: 'Zoom' },
  { icon: '⊟', key: 'Mid',   label: 'Pan' },
  { icon: '⊛', key: 'Click', label: 'Select Event' },
  { icon: 'R',  key: 'R',    label: 'Reset Camera' },
]

export default function ControlsOverlay() {
  return (
    <div style={wrap}>
      <div style={title}>CONTROLS</div>
      {CONTROLS.map(c => (
        <div key={c.label} style={row}>
          <span style={keyChip}>{c.key}</span>
          <span style={label}>{c.label}</span>
        </div>
      ))}
    </div>
  )
}

const wrap: React.CSSProperties = {
  position: 'absolute',
  left: '1rem',
  bottom: '7.5rem',
  background: 'rgba(7,7,20,0.82)',
  border: '1px solid rgba(30,40,80,0.8)',
  borderRadius: 8,
  backdropFilter: 'blur(12px)',
  padding: '0.7rem 0.9rem',
  display: 'flex',
  flexDirection: 'column',
  gap: '0.3rem',
  pointerEvents: 'none',
}

const title: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.55rem',
  fontWeight: 700,
  letterSpacing: '0.22em',
  color: '#00d4ff',
  textTransform: 'uppercase',
  marginBottom: '0.2rem',
}

const row: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
}

const keyChip: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.55rem',
  color: '#475569',
  background: 'rgba(30,40,80,0.6)',
  border: '1px solid rgba(30,40,80,0.9)',
  borderRadius: 3,
  padding: '0.1rem 0.35rem',
  minWidth: '3rem',
  textAlign: 'center',
}

const label: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.62rem',
  color: '#64748b',
}
