import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

const DARK = '#0e0e1e'
const MID  = '#151528'
const CYAN = '#00d4ff'

export default function RobotEntity() {
  const groupRef = useRef<THREE.Group>(null!)
  const eyeRef1 = useRef<THREE.MeshStandardMaterial>(null!)
  const eyeRef2 = useRef<THREE.MeshStandardMaterial>(null!)

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.y = -2.5 + Math.sin(Date.now() * 0.0008) * 0.08
    }
    const pulse = 2.5 + Math.sin(Date.now() * 0.003) * 1.5
    if (eyeRef1.current) eyeRef1.current.emissiveIntensity = pulse
    if (eyeRef2.current) eyeRef2.current.emissiveIntensity = pulse
  })

  return (
    <group ref={groupRef} position={[1.5, -2.5, 1.8]}>
      {/* Platform ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.65, 0]}>
        <ringGeometry args={[1.1, 1.5, 64]} />
        <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.4} transparent opacity={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.65, 0]}>
        <ringGeometry args={[1.5, 1.55, 64]} />
        <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={1.2} transparent opacity={0.8} />
      </mesh>

      {/* Neck */}
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 0.25, 16]} />
        <meshStandardMaterial color={MID} metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Head */}
      <group position={[0, 1.4, 0]}>
        <mesh>
          <sphereGeometry args={[0.68, 32, 32]} />
          <meshStandardMaterial color={DARK} metalness={0.85} roughness={0.15} />
        </mesh>

        {/* Visor slot */}
        <mesh position={[0, 0.02, 0.55]}>
          <boxGeometry args={[0.72, 0.12, 0.12]} />
          <meshStandardMaterial color="#000000" />
        </mesh>

        {/* Left eye */}
        <mesh position={[-0.18, 0.02, 0.6]}>
          <boxGeometry args={[0.22, 0.06, 0.02]} />
          <meshStandardMaterial ref={eyeRef1} color={CYAN} emissive={CYAN} emissiveIntensity={2.5} />
        </mesh>

        {/* Right eye */}
        <mesh position={[0.18, 0.02, 0.6]}>
          <boxGeometry args={[0.22, 0.06, 0.02]} />
          <meshStandardMaterial ref={eyeRef2} color={CYAN} emissive={CYAN} emissiveIntensity={2.5} />
        </mesh>

        {/* Eye glow light */}
        <pointLight color={CYAN} intensity={3} distance={1.5} position={[0, 0, 0.8]} />
      </group>

      {/* Torso */}
      <group position={[0, 0.18, 0]}>
        <RoundedBox args={[1.35, 1.5, 0.95]} radius={0.08} smoothness={4}>
          <meshStandardMaterial color={DARK} metalness={0.75} roughness={0.25} />
        </RoundedBox>

        {/* Chest hexagon logo */}
        <mesh position={[0, 0.22, 0.49]}>
          <cylinderGeometry args={[0.28, 0.28, 0.03, 6]} />
          <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={1.5} />
        </mesh>
        <mesh position={[0, 0.22, 0.52]}>
          <cylinderGeometry args={[0.18, 0.18, 0.03, 6]} />
          <meshStandardMaterial color="#001a2e" emissive={CYAN} emissiveIntensity={0.3} />
        </mesh>

        {/* Chest accent lines */}
        <mesh position={[0, -0.28, 0.49]}>
          <boxGeometry args={[0.8, 0.02, 0.02]} />
          <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0, -0.38, 0.49]}>
          <boxGeometry args={[0.6, 0.015, 0.015]} />
          <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.8} />
        </mesh>
      </group>

      {/* Left shoulder cap */}
      <mesh position={[-0.82, 0.58, 0]}>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color={MID} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Right shoulder cap */}
      <mesh position={[0.82, 0.58, 0]}>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color={MID} metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Left arm */}
      <group position={[-0.95, 0.1, 0]}>
        <RoundedBox args={[0.35, 1.1, 0.42]} radius={0.08} smoothness={4}>
          <meshStandardMaterial color={DARK} metalness={0.75} roughness={0.25} />
        </RoundedBox>
        {/* Arm accent */}
        <mesh position={[0.18, 0, 0]}>
          <boxGeometry args={[0.02, 0.6, 0.38]} />
          <meshStandardMaterial color={MID} metalness={0.9} roughness={0.1} />
        </mesh>
      </group>

      {/* Right arm */}
      <group position={[0.95, 0.1, 0]}>
        <RoundedBox args={[0.35, 1.1, 0.42]} radius={0.08} smoothness={4}>
          <meshStandardMaterial color={DARK} metalness={0.75} roughness={0.25} />
        </RoundedBox>
        <mesh position={[-0.18, 0, 0]}>
          <boxGeometry args={[0.02, 0.6, 0.38]} />
          <meshStandardMaterial color={MID} metalness={0.9} roughness={0.1} />
        </mesh>
      </group>

      {/* Waist */}
      <mesh position={[0, -0.65, 0]}>
        <boxGeometry args={[1.1, 0.28, 0.82]} />
        <meshStandardMaterial color={MID} metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Lower body */}
      <RoundedBox args={[1.25, 0.7, 0.9]} radius={0.06} smoothness={4} position={[0, -1.08, 0]}>
        <meshStandardMaterial color={DARK} metalness={0.75} roughness={0.25} />
      </RoundedBox>

      {/* SNAP-OS text on chest */}
      <pointLight color={CYAN} intensity={1.5} distance={3} position={[0, 0.2, 1.5]} />
    </group>
  )
}
