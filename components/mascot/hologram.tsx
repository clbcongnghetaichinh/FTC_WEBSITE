"use client"

import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

// Glow pieces use additive blending, so they brighten what is behind them like light does.
const additive = {
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false,
} as const

function radialTexture(stops: [number, string][]) {
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const ctx = c.getContext("2d")!
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [o, col] of stops) g.addColorStop(o, col)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Glowing hologram platform under Dung's feet: soft shadow, light pool, rotating rings,
 *  a faint light column and slowly rising data particles. */
export function HologramPlatform({ y, active = true }: { y: number; active?: boolean }) {
  const rings = useRef<THREE.Group>(null)
  const beam = useRef<THREE.Mesh>(null)
  const dots = useRef<THREE.Points>(null)

  const shadow = useMemo(() => radialTexture([[0, "rgba(0,0,0,0.55)"], [1, "rgba(0,0,0,0)"]]), [])
  const pool = useMemo(
    () => radialTexture([[0, "rgba(34,211,238,0.55)"], [0.45, "rgba(34,211,238,0.18)"], [1, "rgba(34,211,238,0)"]]),
    [],
  )
  // Vertical fade for the light column: bright at the base, gone at the top.
  const beamTex = useMemo(() => {
    const c = document.createElement("canvas")
    c.width = 4
    c.height = 128
    const ctx = c.getContext("2d")!
    const g = ctx.createLinearGradient(0, 128, 0, 0)
    g.addColorStop(0, "rgba(34,211,238,0.22)")
    g.addColorStop(1, "rgba(34,211,238,0)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 4, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  const COUNT = 36
  const particles = useMemo(() => {
    const pos = new Float32Array(COUNT * 3)
    const speed = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.6 + Math.random() * 1.1
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = Math.random() * 4
      pos[i * 3 + 2] = Math.sin(a) * r * 0.5
      speed[i] = 0.15 + Math.random() * 0.35
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    return { geo, speed }
  }, [])
  const dotTex = useMemo(() => radialTexture([[0, "rgba(165,243,252,1)"], [0.4, "rgba(34,211,238,0.6)"], [1, "rgba(34,211,238,0)"]]), [])

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    if (rings.current) {
      rings.current.children.forEach((ring, i) => {
        ring.rotation.z += delta * (i % 2 ? -0.25 : 0.4)
        const m = (ring as THREE.Mesh).material as THREE.MeshBasicMaterial
        m.opacity = (i === 0 ? 0.75 : 0.4) * (0.85 + Math.sin(t * 2 + i) * 0.15)
      })
    }
    if (beam.current) {
      const m = beam.current.material as THREE.MeshBasicMaterial
      m.opacity = 0.7 + Math.sin(t * 1.3) * 0.15
    }
    if (dots.current) {
      const a = particles.geo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < COUNT; i++) {
        let py = a.getY(i) + particles.speed[i] * delta
        if (py > 4) py = 0
        a.setY(i, py)
      }
      a.needsUpdate = true
    }
  })

  return (
    <group position={[0, y, 0]} visible={active}>
      {/* The floor pieces are tilted toward the camera, which looks at Dung head-on. */}
      <group rotation-x={-Math.PI / 2 + 0.32}>
      {/* contact shadow */}
      <mesh position={[0, 0, 0.01]} scale={[2.4, 1.2, 1]}>
        <planeGeometry args={[2, 2]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* light pool on the floor */}
      <mesh position={[0, 0, 0.005]} scale={[3.4, 3.4, 1]}>
        <planeGeometry args={[2, 2]} />
        <meshBasicMaterial map={pool} {...additive} />
      </mesh>
      {/* rings, seen in perspective */}
      <group ref={rings}>
        <mesh>
          <ringGeometry args={[1.55, 1.6, 96]} />
          <meshBasicMaterial color="#22d3ee" {...additive} side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <ringGeometry args={[1.85, 1.87, 96, 1, 0, Math.PI * 1.4]} />
          <meshBasicMaterial color="#67e8f9" {...additive} side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <ringGeometry args={[1.15, 1.17, 64, 1, Math.PI, Math.PI * 1.2]} />
          <meshBasicMaterial color="#a5f3fc" {...additive} side={THREE.DoubleSide} />
        </mesh>
      </group>
      </group>
      {/* faint light column behind Dung */}
      <mesh ref={beam} position={[0, 2.2, -0.6]}>
        <planeGeometry args={[3.2, 4.4]} />
        <meshBasicMaterial map={beamTex} {...additive} />
      </mesh>
      <points ref={dots} geometry={particles.geo}>
        <pointsMaterial map={dotTex} size={0.12} sizeAttenuation {...additive} />
      </points>
    </group>
  )
}
