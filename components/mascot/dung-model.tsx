"use client"

import { useMemo, useRef, useState, type ReactNode } from "react"
import { useFrame } from "@react-three/fiber"
import { RoundedBox, useTexture } from "@react-three/drei"
import * as THREE from "three"

// Colors taken from the mascot drawing (public/mascot/dung.webp).
const C = {
  blue: "#3d9ccf",
  face: "#e4f0f8",
  iris: "#3e6fae",
  ring: "#1e2d45",
  pupil: "#0d1017",
  cheek: "#f08a70",
  mouth: "#1e2d45",
  tongue: "#e8766a",
  shirt: "#cfe5f1",
  navy: "#22344f",
}

export type DungPose = "wave" | "present" | "point" | "cheer" | "idle"

/** Values the stage writes every frame; the model eases toward them. */
export type DungRig = {
  pose: DungPose
  // -1 = turn toward the viewer's left, 1 = toward the right, 0 = face front.
  face: number
  // Seconds timestamp of the last click, for the hop.
  pokedAt: number
  hovered: boolean
  // Where the mouse is, relative to Dung (-1..1 each way); the head turns toward it.
  lookX: number
  lookY: number
  // Sideways speed while flying between spots, for a little lean.
  lean: number
  // Turntable angle scrubbed by horizontal mouse movement (radians, 0 = facing the viewer).
  spin: number
}

export function createRig(): DungRig {
  return { pose: "wave", face: 0, pokedAt: -10, hovered: false, lookX: 0, lookY: 0, lean: 0, spin: 0 }
}

// Glossy "vinyl toy" materials, lit by the studio environment.
function Gloss({ color, rough = 0.38 }: { color: string; rough?: number }) {
  return <meshPhysicalMaterial color={color} roughness={rough} clearcoat={0.7} clearcoatRoughness={0.25} />
}
function Matte({ color }: { color: string }) {
  return <meshStandardMaterial color={color} roughness={0.75} />
}

function Eye({ x, eyeRef }: { x: number; eyeRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group position={[x, 0.12, 0]}>
      <group ref={eyeRef}>
        {/* domed eye: dark rim, blue iris, black pupil, two glints */}
        <mesh scale={[1, 1, 0.35]}>
          <sphereGeometry args={[0.2, 32, 32]} />
          <Gloss color={C.ring} rough={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.066]} scale={[1, 1, 0.3]}>
          <sphereGeometry args={[0.165, 32, 32]} />
          <meshPhysicalMaterial color={C.iris} roughness={0.15} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0, 0.11]} scale={[1, 1, 0.3]}>
          <sphereGeometry args={[0.095, 32, 32]} />
          <meshPhysicalMaterial color={C.pupil} roughness={0.1} clearcoat={1} />
        </mesh>
        <mesh position={[0.055, 0.07, 0.135]}>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.06, -0.06, 0.13]} scale={[1.4, 0.8, 0.5]}>
          <sphereGeometry args={[0.025, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  )
}

function Antenna() {
  const geometry = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.1, 0, 0),
      new THREE.Vector3(0.3, 0.42, 0),
      new THREE.Vector3(0.02, 0.62, 0),
      new THREE.Vector3(0.38, 0.95, 0),
    ]
    const path = new THREE.CurvePath<THREE.Vector3>()
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]))
    return new THREE.TubeGeometry(path, 64, 0.05, 12, false)
  }, [])
  const tip = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (tip.current) {
      const m = tip.current.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = 0.35 + Math.sin(clock.elapsedTime * 3) * 0.25
    }
  })

  return (
    <group position={[0.05, 0.72, 0]}>
      <mesh geometry={geometry}>
        <Gloss color={C.blue} />
      </mesh>
      <mesh ref={tip} position={[0.38, 0.95, 0]}>
        <sphereGeometry args={[0.11, 32, 32]} />
        <meshPhysicalMaterial color={C.blue} emissive="#7fd3ff" emissiveIntensity={0.4} clearcoat={1} roughness={0.2} />
      </mesh>
    </group>
  )
}

function Limb({ length, radius, color, children }: { length: number; radius: number; color: string; children?: ReactNode }) {
  return (
    <group>
      <mesh position={[0, -length / 2, 0]}>
        <capsuleGeometry args={[radius, length, 10, 20]} />
        <Gloss color={color} />
      </mesh>
      <group position={[0, -length, 0]}>{children}</group>
    </group>
  )
}

function Hand() {
  return (
    <mesh position={[0, -0.12, 0]} scale={[1, 1.25, 0.8]}>
      <sphereGeometry args={[0.17, 32, 32]} />
      <Gloss color={C.navy} />
    </mesh>
  )
}

// Arm angles for each pose, as rotations around z: [left shoulder, right shoulder, left elbow,
// right elbow] ("left" = the viewer's left). 0 = hanging straight down; positive turns the right
// arm outward and up, negative the left. The elbow angle adds on top of the shoulder's.
type ArmAngles = [number, number, number, number]

function armTargets(pose: DungPose, face: number, t: number, excited: boolean): ArmAngles {
  // Wave: the forearm swings at the elbow; the shoulder moves a little, slightly ahead of it
  // (follow-through), so the arm reads as one fluid motion instead of a hinge.
  const f = excited ? 9 : 4.2
  const swing = Math.sin(t * f)
  const lead = Math.sin(t * f + 0.9)
  switch (pose) {
    case "wave":
      return [-0.12, 1.5 + lead * (excited ? 0.08 : 0.05), -0.1, 1.2 + swing * (excited ? 0.5 : 0.36)]
    case "present": {
      const o = Math.sin(t * 2.2) * 0.06
      return face < 0 ? [-0.9 + o, 0.15, -0.55 + o * 1.5, 0.12] : [-0.15, 0.9 + o, -0.12, 0.55 + o * 1.5]
    }
    case "point": {
      const o = Math.sin(t * 2.5) * 0.04
      return face < 0 ? [-1.45 + o, 0.12, -0.08, 0.1] : [-0.12, 1.45 + o, -0.1, 0.08]
    }
    case "cheer": {
      const pump = Math.sin(t * 6) * 0.2
      return [-2.4 - pump, 2.4 + pump, -0.35 - pump * 0.8, 0.35 + pump * 0.8]
    }
    default: {
      const sway = Math.sin(t * 1.4) * 0.05
      return [-0.12 - sway * 0.5, 0.12 + sway, -0.12, 0.12 + sway * 0.6]
    }
  }
}

export type DungParts = {
  root: THREE.Object3D | null
  body: THREE.Object3D | null
  head: THREE.Object3D | null
  armL: THREE.Object3D | null
  armR: THREE.Object3D | null
  // Forearms, if the model has elbows (the 3D file does; the built-in model doesn't).
  foreL?: THREE.Object3D | null
  foreR?: THREE.Object3D | null
  eyes: (THREE.Object3D | null)[]
  mouth: THREE.Object3D | null
  // The zigzag antenna, if the model has it as its own part; it springs after the head.
  antenna?: THREE.Object3D | null
}

// ---- Springs -------------------------------------------------------------------------------
// Every moving part follows its target through a damped spring instead of a plain ease, so
// motions start softly, slightly overshoot and settle: the "follow-through" that makes
// animation look alive. Velocities are kept per object and channel.
const velocities = new WeakMap<THREE.Object3D, Record<string, number>>()
const restPositions = new WeakMap<THREE.Object3D, THREE.Vector3>()

function spring(
  o: THREE.Object3D | null | undefined,
  channel: "rx" | "ry" | "rz" | "py" | "px" | "sy",
  target: number,
  stiffness: number,
  damping: number,
  delta: number,
) {
  if (!o) return
  let v = velocities.get(o)
  if (!v) velocities.set(o, (v = {}))
  const read = () =>
    channel === "rx" ? o.rotation.x : channel === "ry" ? o.rotation.y : channel === "rz" ? o.rotation.z
    : channel === "px" ? o.position.x : channel === "py" ? o.position.y : o.scale.y
  const write = (x: number) => {
    if (channel === "rx") o.rotation.x = x
    else if (channel === "ry") o.rotation.y = x
    else if (channel === "rz") o.rotation.z = x
    else if (channel === "px") o.position.x = x
    else if (channel === "py") o.position.y = x
    else o.scale.y = x
  }
  // Small fixed sub-steps keep the spring stable when a frame takes long.
  const dt = Math.min(delta, 1 / 20)
  const steps = Math.ceil(dt / (1 / 120))
  const h = dt / steps
  let x = read()
  let vel = v[channel] ?? 0
  for (let i = 0; i < steps; i++) {
    vel += ((target - x) * stiffness - vel * damping) * h
    x += vel * h
  }
  v[channel] = vel
  write(x)
}

function rest(o: THREE.Object3D) {
  let r = restPositions.get(o)
  if (!r) restPositions.set(o, (r = o.position.clone()))
  return r
}

// Blink and glance timing: random intervals, so it never looks mechanical.
const life = { nextBlink: 2, blinkStart: -1, doubleBlink: false, nextGlance: 1.5, glanceX: 0, glanceY: 0, lastHeadY: 0 }

/** Moves Dung's parts for one frame: pose, breathing, hop, head and eyes following the mouse,
 *  springy antenna, blinking and talking. */
export function driveDung(p: DungParts, rig: DungRig, t: number, delta: number) {
  const now = performance.now() / 1000
  const sincePoke = now - rig.pokedAt
  const excited = sincePoke < 1.4 || rig.hovered

  if (p.body) {
    // Breathing, a gentle idle bob, and a hop with anticipation (crouch), stretch and landing squash.
    const breathe = Math.sin(t * 1.7)
    let lift = rig.pose === "cheer" ? Math.abs(Math.sin(t * 6)) * 0.12 : breathe * 0.025
    let stretch = 1 + breathe * 0.012
    if (sincePoke < 0.12) {
      stretch -= Math.sin((sincePoke / 0.12) * Math.PI) * 0.07 // crouch
    } else if (sincePoke < 0.62) {
      const k = (sincePoke - 0.12) / 0.5
      lift += Math.sin(k * Math.PI) * 0.5
      stretch += Math.sin(k * Math.PI) * 0.05 // stretch in the air
    } else if (sincePoke < 0.82) {
      stretch -= Math.sin(((sincePoke - 0.62) / 0.2) * Math.PI) * 0.08 // land
    }
    spring(p.body, "py", lift, 260, 18, delta)
    spring(p.body, "sy", stretch, 300, 16, delta)
    const sx = 1 / Math.sqrt(Math.max(p.body.scale.y, 0.5))
    p.body.scale.x = p.body.scale.z = sx
  }

  if (p.root) {
    spring(p.root, "ry", rig.face * 0.45 * Math.cos(rig.spin) + rig.lookX * 0.18 + rig.spin, 40, 9, delta)
    // Lean into flight, plus a slow weight shift from foot to foot.
    spring(p.root, "rz", -rig.lean + Math.sin(t * 0.9) * 0.025, 60, 10, delta)
  }

  // Occasional glance to a new nearby point, added to following the mouse.
  if (t > life.nextGlance) {
    life.glanceX = (Math.random() - 0.5) * 0.35
    life.glanceY = (Math.random() - 0.5) * 0.2
    life.nextGlance = t + 1.2 + Math.random() * 2.4
  }

  if (p.head) {
    const prevY = p.head.rotation.y
    spring(p.head, "ry", rig.lookX * 0.5 + life.glanceX * 0.4, 70, 11, delta)
    spring(p.head, "rx", -rig.lookY * 0.3 - life.glanceY * 0.3, 70, 11, delta)
    // Curious head tilt, bigger while excited.
    spring(p.head, "rz", Math.sin(t * 1.3) * 0.04 + (excited ? Math.sin(t * 3) * 0.05 : 0), 50, 9, delta)
    life.lastHeadY = (p.head.rotation.y - prevY) / Math.max(delta, 1e-3)
  }

  if (p.antenna) {
    // The antenna lags behind head turns and the hop, then wobbles back: secondary motion.
    const fromHead = -life.lastHeadY * 0.06
    const fromHop = p.body ? -(p.body.scale.y - 1) * 2.5 : 0
    spring(p.antenna, "rz", fromHead + Math.sin(t * 2.1) * 0.04, 90, 5, delta)
    spring(p.antenna, "rx", fromHop, 90, 5, delta)
  }

  const [l, r, el, er] = armTargets(rig.pose, rig.face, t, excited)
  const elbows = !!(p.foreL && p.foreR)
  // Upper arms are stiffer than forearms, so the forearm trails a little (follow-through).
  spring(p.armL, "rz", elbows ? l : l + el, 140, 15, delta)
  spring(p.armR, "rz", elbows ? r : r + er, 140, 15, delta)
  spring(p.foreL, "rz", el, 110, 11, delta)
  spring(p.foreR, "rz", er, 110, 11, delta)

  // Blinks: quick close, slower open; sometimes a double blink.
  if (t > life.nextBlink && life.blinkStart < 0) life.blinkStart = t
  let lid = 1
  if (life.blinkStart >= 0) {
    const k = (t - life.blinkStart) / 0.18
    lid = k < 0.4 ? 1 - k / 0.4 : Math.min(1, (k - 0.4) / 0.6)
    lid = Math.max(0.06, lid)
    if (k >= 1) {
      life.blinkStart = -1
      life.doubleBlink = !life.doubleBlink && Math.random() < 0.25
      life.nextBlink = t + (life.doubleBlink ? 0.12 : 2.4 + Math.random() * 3)
    }
  }
  for (const eye of p.eyes) {
    if (!eye) continue
    eye.scale.y = lid
    // Pupils drift toward where Dung is looking.
    const base = rest(eye)
    eye.position.x = THREE.MathUtils.damp(eye.position.x, base.x + (rig.lookX * 0.5 + life.glanceX) * 0.04, 12, delta)
    eye.position.y = THREE.MathUtils.damp(eye.position.y, base.y + (rig.lookY * 0.5 + life.glanceY) * 0.03, 12, delta)
  }

  if (p.mouth) {
    // Mouth "talks" while excited, rests in a smile otherwise.
    const open = excited ? 1.2 + Math.abs(Math.sin(t * 11)) * 0.25 : 1
    spring(p.mouth, "sy", open, 200, 14, delta)
  }
}

export function DungModel({ rig, onPoke }: { rig: DungRig; onPoke: () => void }) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const eyeL = useRef<THREE.Group>(null)
  const eyeR = useRef<THREE.Group>(null)
  const mouth = useRef<THREE.Mesh>(null)
  const [, setHover] = useState(false)
  const logo = useTexture("/ftc-logo.png")
  logo.colorSpace = THREE.SRGBColorSpace

  useFrame((state, delta) =>
    driveDung(
      {
        root: root.current,
        body: body.current,
        head: head.current,
        armL: armL.current,
        armR: armR.current,
        eyes: [eyeL.current, eyeR.current],
        mouth: mouth.current,
      },
      rig,
      state.clock.elapsedTime,
      delta,
    ),
  )

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation()
        onPoke()
      }}
      onPointerOver={() => {
        rig.hovered = true
        setHover(true)
        document.body.style.cursor = "pointer"
      }}
      onPointerOut={() => {
        rig.hovered = false
        setHover(false)
        document.body.style.cursor = ""
      }}
    >
      <group ref={body}>
        {/* Head */}
        <group ref={head} position={[0, 1.55, 0]}>
          <RoundedBox args={[1.9, 1.5, 1]} radius={0.4} smoothness={8}>
            <Gloss color={C.blue} />
          </RoundedBox>
          <RoundedBox args={[1.42, 1.06, 0.14]} radius={0.06} smoothness={6} position={[0, -0.02, 0.45]}>
            <meshPhysicalMaterial color={C.face} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} />
          </RoundedBox>

          <group position={[0, 0, 0.53]}>
            <Eye x={-0.36} eyeRef={eyeL} />
            <Eye x={0.36} eyeRef={eyeR} />
            {[-0.47, 0.47].map((x) => (
              <mesh key={x} position={[x, -0.2, 0]} scale={[1, 0.8, 0.25]}>
                <sphereGeometry args={[0.065, 20, 20]} />
                <meshStandardMaterial color={C.cheek} roughness={0.6} />
              </mesh>
            ))}
            <mesh ref={mouth} position={[0, -0.13, 0.005]} rotation={[0, 0, Math.PI]}>
              <circleGeometry args={[0.17, 40, 0, Math.PI]} />
              <meshBasicMaterial color={C.mouth} />
            </mesh>
          </group>

          {[-1, 1].map((side) => (
            <RoundedBox key={side} args={[0.18, 0.52, 0.44]} radius={0.07} smoothness={4} position={[side * 1.0, -0.02, 0]}>
              <Gloss color={C.blue} />
            </RoundedBox>
          ))}

          <Antenna />
        </group>

        {/* Polo shirt */}
        <group position={[0, 0.35, 0]}>
          <RoundedBox args={[1.3, 1.0, 0.8]} radius={0.2} smoothness={6}>
            <Matte color={C.shirt} />
          </RoundedBox>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.17, 0.43, 0.37]} rotation={[0.25, 0, side * 0.75]}>
              <boxGeometry args={[0.42, 0.14, 0.06]} />
              <Matte color={C.navy} />
            </mesh>
          ))}
          <mesh position={[0, 0.2, 0.402]}>
            <boxGeometry args={[0.07, 0.34, 0.02]} />
            <Matte color={C.navy} />
          </mesh>
          {[0.32, 0.22, 0.12].map((y) => (
            <mesh key={y} position={[0, y, 0.415]}>
              <sphereGeometry args={[0.02, 12, 12]} />
              <Gloss color={C.shirt} />
            </mesh>
          ))}
          <group position={[0.36, 0.12, 0.402]}>
            <mesh>
              <cylinderGeometry args={[0.15, 0.15, 0.02, 40]} />
              <Gloss color={C.navy} />
            </mesh>
            <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.125, 40]} />
              <meshBasicMaterial map={logo} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          </group>

          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.72, 0.3, 0]} rotation={[0, 0, side * 0.5]}>
              <cylinderGeometry args={[0.22, 0.27, 0.36, 24]} />
              <Matte color={C.shirt} />
            </mesh>
          ))}

          <group ref={armL} position={[-0.78, 0.22, 0]} rotation={[0, 0, -0.12]}>
            <Limb length={0.5} radius={0.13} color={C.blue}>
              <Hand />
            </Limb>
          </group>
          <group ref={armR} position={[0.78, 0.22, 0]} rotation={[0, 0, 2.35]}>
            <Limb length={0.5} radius={0.13} color={C.blue}>
              <Hand />
            </Limb>
          </group>
        </group>

        {/* Shorts and legs */}
        <RoundedBox args={[1.26, 0.55, 0.78]} radius={0.14} smoothness={6} position={[0, -0.38, 0]}>
          <Matte color={C.navy} />
        </RoundedBox>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.32, -0.62, 0]}>
            <Limb length={0.3} radius={0.21} color={C.blue} />
          </group>
        ))}
      </group>
    </group>
  )
}

// Height of the model from the soles to the antenna tip, and its middle, in model units.
export const DUNG_HEIGHT = 4.45
export const DUNG_CENTER_Y = 1.1
export const DUNG_FEET_Y = -1.13
