"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Environment, Html, Lightformer } from "@react-three/drei"
import * as THREE from "three"
import { mascot, type DungSpotId } from "@/lib/mascot"
import { DungGlb } from "./dung-glb"
import { HologramPlatform } from "./hologram"
import { DUNG_FEET_Y, DUNG_HEIGHT, DungModel, createRig, type DungPose, type DungRig } from "./dung-model"

function Typewriter({ text }: { text: string }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    setN(0)
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 28)
    return () => window.clearInterval(id)
  }, [text])
  return (
    <>
      {text.slice(0, n)}
      <span className="opacity-0">{text.slice(n)}</span>
    </>
  )
}

/** Moves Dung to the spot nearest the middle of the screen, and sizes him to fit it. */
function Follower({ rig }: { rig: DungRig }) {
  const group = useRef<THREE.Group>(null)
  const [spot, setSpot] = useState<DungSpotId>("hero")
  const [lineIndex, setLineIndex] = useState(0)
  const [showBubble, setShowBubble] = useState(false)
  const current = useRef<DungSpotId | null>(null)
  const placed = useRef(false)
  const travel = useRef({ x: 0, y: 0 })
  const ndc = useMemo(() => new THREE.Vector3(), [])
  // Keep the bubble inside Dung's fixed layer (not the scrolling page body).
  const stageRef = useMemo(
    () => ({ current: document.querySelector<HTMLElement>("[data-dung-stage]") ?? document.body }),
    [],
  )

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const vh = window.innerHeight
    let best: { el: HTMLElement; r: DOMRect; d: number } | null = null
    document.querySelectorAll<HTMLElement>("[data-dung-spot]").forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.height === 0) return
      const visible = r.bottom > 0 && r.top < vh
      const d = Math.abs(r.top + r.height / 2 - vh / 2) + (visible ? 0 : 10000)
      if (!best || d < best.d) best = { el, r, d }
    })
    if (!best) return
    const { el, r } = best as { el: HTMLElement; r: DOMRect }
    const id = el.dataset.dungSpot as DungSpotId
    if (id !== current.current) {
      current.current = id
      setSpot(id)
      setLineIndex(0)
    }
    rig.pose = (el.dataset.dungPose as DungPose) ?? "idle"
    rig.face = Number(el.dataset.dungFace ?? 0)

    // Screen pixels -> world units on the z=0 plane.
    const px = state.viewport.height / state.size.height
    const s = Math.min((r.height * 0.78) / DUNG_HEIGHT, (r.width * 0.9) / 3.4) * px
    const x = (r.left + r.width / 2 - state.size.width / 2) * px
    const feet = -(r.bottom - r.height * 0.03 - state.size.height / 2) * px
    const prevX = g.position.x
    // On the first frame, appear right where the 2D drawing was instead of flying in.
    const ty = feet - DUNG_FEET_Y * s
    if (!placed.current) {
      g.position.set(x, ty, 0)
      g.scale.setScalar(s)
      placed.current = true
    } else {
      // Fly with a soft spring: eases out, a tiny overshoot, then settles.
      const dt = Math.min(delta, 1 / 20)
      const vel = travel.current
      vel.x += ((x - g.position.x) * 18 - vel.x * 7.5) * dt
      vel.y += ((ty - g.position.y) * 18 - vel.y * 7.5) * dt
      g.position.x += vel.x * dt
      g.position.y += vel.y * dt
      g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 5, delta))
    }
    const sc = g.scale.x
    rig.lean = THREE.MathUtils.clamp(((g.position.x - prevX) / Math.max(delta, 1e-3)) * 0.04, -0.3, 0.3)

    ndc.set(g.position.x, g.position.y + 1.6 * sc, 0).project(state.camera)
    rig.lookX = THREE.MathUtils.clamp(state.pointer.x - ndc.x, -1, 1)
    rig.lookY = THREE.MathUtils.clamp(state.pointer.y - ndc.y, -1, 1)

    const settled = Math.abs(g.position.x - x) < 0.3 && r.bottom > 0 && r.top < vh
    if (settled !== showBubble) setShowBubble(settled)
  })

  const lines = mascot.lines[spot]
  const poke = () => {
    rig.pokedAt = performance.now() / 1000
    setLineIndex((i) => (i + 1) % lines.length)
  }

  return (
    <group ref={group} scale={0.001}>
      {mascot.modelUrl ? <DungGlb rig={rig} onPoke={poke} /> : <DungModel rig={rig} onPoke={poke} />}
      <HologramPlatform y={DUNG_FEET_Y} />
      <Html position={[0, 3.5, 0]} center zIndexRange={[20, 0]} portal={stageRef}>
        <div
          className={`w-max max-w-[280px] -translate-y-1/2 rounded-ftc-card border border-ftc-accent/40 bg-ftc-surface-2/95 px-4 py-3 text-base font-bold leading-snug text-ftc-ink shadow-ftc-overlay backdrop-blur-sm transition-opacity duration-200 ease-out ${
            showBubble ? "opacity-100" : "opacity-0"
          }`}
        >
          <Typewriter text={lines[lineIndex] ?? ""} />
        </div>
      </Html>
    </group>
  )
}

function Ready() {
  useEffect(() => {
    document.documentElement.dataset.dung = "ready"
    window.dispatchEvent(new Event("dung:ready"))
    return () => {
      delete document.documentElement.dataset.dung
    }
  }, [])
  return null
}

// Mouse scrub: moving the mouse sideways turns Dung like scrubbing a turntable video.
// A full screen-width move turns him SENSITIVITY of a full circle. The spring in the model
// does the smoothing, so fast moves never jump. After a pause he turns back to face visitors.
const SENSITIVITY = 0.8
const MAX_SPIN = Math.PI
const RETURN_AFTER_MS = 2500

function useMouseScrub(rig: DungRig) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let prevX: number | null = null
    let target = 0
    let lastMove = 0
    let raf = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      if (prevX !== null) {
        const delta = e.clientX - prevX
        target = THREE.MathUtils.clamp(target + (delta / window.innerWidth) * SENSITIVITY * Math.PI * 2, -MAX_SPIN, MAX_SPIN)
        lastMove = performance.now()
      }
      prevX = e.clientX
    }
    const tick = () => {
      // Ease back toward the front once the mouse has been still for a moment.
      if (performance.now() - lastMove > RETURN_AFTER_MS) target *= 0.96
      rig.spin = target
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener("pointermove", onMove)
      cancelAnimationFrame(raf)
    }
  }, [rig])
}

export default function DungScene() {
  const rig = useMemo(createRig, [])
  useMouseScrub(rig)
  return (
    <Canvas
      eventSource={document.body}
      eventPrefix="client"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 10], fov: 30 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
    >
      {/* Studio lighting: soft white key, cyan rim lights from behind, a cool fill from the
          platform below so Dung picks up the hologram's glow. */}
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 6]} intensity={1.7} color="#f2f7ff" />
      <directionalLight position={[-5, 3, -4]} intensity={2.2} color="#22d3ee" />
      <directionalLight position={[5, 2, -4]} intensity={1.4} color="#7dd3fc" />
      <pointLight position={[0, -1, 1.5]} intensity={6} distance={6} color="#22d3ee" />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} position={[0, 4, 6]} scale={[10, 4, 1]} />
        <Lightformer intensity={1.6} position={[-6, 0, 2]} rotation-y={Math.PI / 2} scale={[8, 6, 1]} color="#22d3ee" />
        <Lightformer intensity={1.2} position={[6, 0, 2]} rotation-y={-Math.PI / 2} scale={[8, 6, 1]} color="#a5f3fc" />
        <Lightformer form="ring" intensity={1.5} position={[0, -3, 3]} scale={3} color="#67e8f9" />
      </Environment>
      <Suspense fallback={null}>
        <Follower rig={rig} />
        <Ready />
      </Suspense>
    </Canvas>
  )
}
