import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars, OrbitControls } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import ChainCube from './ChainCube'
import RobotEntity from './RobotEntity'
import type { BifrostEvent } from '../../types/events'

// ── Cube chain config ─────────────────────────────────────────────────────────

const CUBE_CHAIN = [
  { offset: [-6.5, -0.2, 2.5],  scale: 1.38, color: '#d946ef' }, // 1243 – front, magenta
  { offset: [-3.2, 1.0,  0.2],  scale: 1.12, color: '#9333ea' }, // 1242 – purple
  { offset: [0.5,  2.2, -2.2],  scale: 0.92, color: '#4f46e5' }, // 1241 – indigo
  { offset: [4.0,  3.2, -4.8],  scale: 0.76, color: '#0ea5e9' }, // 1240 – sky
  { offset: [7.2,  4.0, -7.0],  scale: 0.61, color: '#22d3ee' }, // extra – cyan
]

// ── Beam connector between two cube centres ───────────────────────────────────

function Beam({ from, to, color }: { from: THREE.Vector3; to: THREE.Vector3; color: string }) {
  const dir = to.clone().sub(from)
  const len = dir.length()
  const mid = from.clone().lerp(to, 0.5)
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize(),
  )

  return (
    <group position={mid.toArray()} quaternion={q.toArray() as [number, number, number, number]}>
      <mesh>
        <cylinderGeometry args={[0.025, 0.025, len, 6]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={4} />
      </mesh>
    </group>
  )
}

// ── Floor ring platform ───────────────────────────────────────────────────────

function FloorGrid() {
  return (
    <group position={[0, -4.5, 0]}>
      {[2, 4, 6, 8, 11].map(r => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.015, r + 0.015, 96]} />
          <meshStandardMaterial
            color="#00d4ff"
            emissive="#00d4ff"
            emissiveIntensity={0.35}
            transparent
            opacity={0.25 - r * 0.015}
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Ambient particle field ────────────────────────────────────────────────────

function Particles() {
  const count = 120
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 40
      pos[i * 3 + 1] = (Math.random() - 0.5) * 20
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])

  const ref = useRef<THREE.Points>(null!)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.01
  })

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#00d4ff" size={0.06} transparent opacity={0.5} sizeAttenuation />
    </points>
  )
}

// ── Scene content (inside Canvas) ────────────────────────────────────────────

interface SceneProps {
  events: BifrostEvent[]
  selectedId: number
  onSelectEvent: (id: number) => void
  lastSealedAt?: number
}

function SceneContent({ events, selectedId, onSelectEvent, lastSealedAt }: SceneProps) {
  const sealedEvents = events.filter(e => e.sealed).slice(0, 5)

  return (
    <>
      <color attach="background" args={['#04040e']} />
      <fog attach="fog" args={['#04040e', 18, 45]} />

      <ambientLight intensity={0.06} color="#0a0a2e" />
      <directionalLight position={[5, 10, 5]} intensity={0.3} color="#4488ff" />

      <Stars radius={80} depth={50} count={3000} factor={3} saturation={0.3} fade speed={0.5} />
      <Particles />
      <FloorGrid />
      <RobotEntity />

      {/* Chain cubes */}
      {CUBE_CHAIN.map((cfg, i) => {
        const ev = sealedEvents[i] ?? { id: 1240 - i, sealed: true }
        const pos = cfg.offset as [number, number, number]
        const isSelected = ev.id === selectedId
        return (
          <ChainCube
            key={ev.id}
            position={pos}
            scale={cfg.scale}
            color={cfg.color}
            eventId={ev.id}
            isSelected={isSelected}
            onClick={() => onSelectEvent(ev.id)}
            pulseAt={isSelected ? lastSealedAt : undefined}
          />
        )
      })}

      {/* Connector beams */}
      {CUBE_CHAIN.slice(0, -1).map((cfg, i) => (
        <Beam
          key={i}
          from={new THREE.Vector3(...(cfg.offset as [number, number, number]))}
          to={new THREE.Vector3(...(CUBE_CHAIN[i + 1].offset as [number, number, number]))}
          color="#22d3ee"
        />
      ))}

      <OrbitControls
        target={[-1, 1.5, 0]}
        enablePan={false}
        minDistance={6}
        maxDistance={24}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.2}
      />

      <EffectComposer>
        <Bloom
          luminanceThreshold={0.18}
          luminanceSmoothing={0.85}
          intensity={1.6}
          radius={0.55}
        />
      </EffectComposer>
    </>
  )
}

// ── Exported canvas wrapper ───────────────────────────────────────────────────

export default function BifrostScene({ events, selectedId, onSelectEvent, lastSealedAt }: SceneProps) {
  return (
    <Canvas
      camera={{ position: [3, 5, 14], fov: 50 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
    >
      <SceneContent events={events} selectedId={selectedId} onSelectEvent={onSelectEvent} lastSealedAt={lastSealedAt} />
    </Canvas>
  )
}
