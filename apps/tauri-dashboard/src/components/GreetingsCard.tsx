import { useRef, useEffect } from 'react'

const F = "'JetBrains Mono','Fira Code',monospace"

function WaveViz() {
  const canvasRef = useRef<HTMLCanvasElement>(null!)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')!
    let frame = 0
    let raf: number

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const bars = 20
      const bw = canvas.width / bars
      for (let i = 0; i < bars; i++) {
        const h = (Math.sin(frame * 0.06 + i * 0.6) * 0.5 + 0.5) * canvas.height * 0.85 + 2
        ctx.fillStyle = `rgba(0,212,255,${0.5 + (h / canvas.height) * 0.5})`
        ctx.fillRect(i * bw + 1, canvas.height - h, bw - 2, h)
      }
      frame++
      raf = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={canvasRef} width={80} height={36} style={{ display: 'block' }} />
}

export default function GreetingsCard() {
  return (
    <div style={card}>
      <div style={title}>GREETINGS, ARCHITECT</div>
      <div style={row}>
        <span style={sub}>All systems nominal. Bifrost chain operational.</span>
        <WaveViz />
      </div>
    </div>
  )
}

const card: React.CSSProperties = {
  background: 'rgba(7, 7, 20, 0.82)',
  border: '1px solid rgba(0, 180, 255, 0.15)',
  borderRadius: 8,
  backdropFilter: 'blur(14px)',
  padding: '0.85rem 1.2rem',
  minWidth: 260,
  flex: 1,
}

const title: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.7rem',
  fontWeight: 700,
  letterSpacing: '0.16em',
  color: '#00d4ff',
  marginBottom: '0.4rem',
}

const row: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '0.75rem',
}

const sub: React.CSSProperties = {
  fontFamily: F,
  fontSize: '0.65rem',
  color: '#64748b',
  lineHeight: 1.5,
  flex: 1,
}
