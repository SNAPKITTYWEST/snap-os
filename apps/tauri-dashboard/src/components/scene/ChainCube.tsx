import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

interface Props {
  position: [number, number, number]
  scale: number
  color: string
  eventId: number
  isSelected: boolean
  onClick: () => void
  pulseAt?: number  // timestamp — triggers a brief emissive burst when updated
}

export default function ChainCube({ position, scale, color, eventId, isSelected, onClick, pulseAt }: Props) {
  const groupRef  = useRef<THREE.Group>(null!)
  const innerRef  = useRef<THREE.Mesh>(null!)
  const glowMatRef = useRef<THREE.MeshStandardMaterial>(null!)
  const pulseUntil = useRef(0)  // epoch ms until which the burst runs

  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), [])

  // Fire a 700 ms emissive burst whenever a new event is sealed and this cube is selected
  useEffect(() => {
    if (pulseAt && pulseAt > 0) pulseUntil.current = Date.now() + 700
  }, [pulseAt])

  useFrame((_, delta) => {
    const pulsing = Date.now() < pulseUntil.current

    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (pulsing ? 1.4 : isSelected ? 0.6 : 0.2)
    }
    if (glowMatRef.current) {
      const t = Date.now() * 0.002
      if (pulsing) {
        const progress = (pulseUntil.current - Date.now()) / 700
        glowMatRef.current.emissiveIntensity = 1.5 + Math.sin(t * 12) * 0.5 * progress
      } else {
        glowMatRef.current.emissiveIntensity = isSelected
          ? 0.6 + Math.sin(t * 3) * 0.4
          : 0.25 + Math.sin(t) * 0.1
      }
    }
    if (innerRef.current) {
      innerRef.current.rotation.x += delta * (pulsing ? 1.2 : 0.4)
      innerRef.current.rotation.z += delta * (pulsing ? 1.0 : 0.3)
    }
  })

  const c = new THREE.Color(color)

  return (
    <group position={position} scale={scale} onClick={onClick}>
      {/* Outer translucent body */}
      <mesh>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial
          ref={glowMatRef}
          color={color}
          transparent
          opacity={isSelected ? 0.14 : 0.07}
          emissive={color}
          emissiveIntensity={isSelected ? 0.6 : 0.25}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Wireframe cage */}
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={color} transparent opacity={isSelected ? 1.0 : 0.7} />
      </lineSegments>

      {/* Inner spinning cube */}
      <mesh ref={innerRef}>
        <boxGeometry args={[0.55, 0.55, 0.55]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 4 : 2.5}
        />
      </mesh>

      {/* Corner accent glow using rounded box */}
      <RoundedBox args={[1.9, 1.9, 1.9]} radius={0.05} smoothness={2}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={0.03}
          emissive={color}
          emissiveIntensity={0.8}
          wireframe
        />
      </RoundedBox>

      {/* Event ID label */}
      <Text
        position={[0, -1.38, 1.05]}
        fontSize={0.32}
        color={color}
        anchorX="center"
        anchorY="middle"
        font={undefined}
        outlineWidth={0.02}
        outlineColor={new THREE.Color(0, 0, 0)}
      >
        {String(eventId)}
      </Text>

      {/* Point light for local bloom */}
      <pointLight color={c} intensity={isSelected ? 6 : 2.5} distance={4} decay={2} />
    </group>
  )
}
