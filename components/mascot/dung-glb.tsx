"use client"

import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { useGLTF } from "@react-three/drei"
import * as THREE from "three"
import { mascot } from "@/lib/mascot"
import { DUNG_FEET_Y, DUNG_HEIGHT, driveDung, type DungRig } from "./dung-model"

/**
 * Dung from the 3D file (public/mascot/dung.glb, made by scripts/mascot/build_dung.py).
 * The site moves the file's named parts itself, so the poses match the page and the head
 * can follow the mouse. The file's own animation clips are kept for use elsewhere.
 */
export function DungGlb({ rig, onPoke }: { rig: DungRig; onPoke: () => void }) {
  const root = useRef<THREE.Group>(null)
  const { scene } = useGLTF(mascot.modelUrl)

  // Size the model to Dung's standard height, standing on the same ground line.
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    const k = DUNG_HEIGHT / Math.max(box.max.y - box.min.y, 1e-6)
    return { scale: k, y: DUNG_FEET_Y - box.min.y * k }
  }, [scene])

  // Let the glossy parts pick up more of the studio reflections.
  useMemo(() => {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined
      if (!m || !("envMapIntensity" in m)) return
      m.envMapIntensity = 1.35
      if ("clearcoat" in m && m.clearcoat > 0) m.clearcoatRoughness = Math.min(m.clearcoatRoughness, 0.12)
    })
  }, [scene])

  const parts = useMemo(() => {
    const get = (name: string) => scene.getObjectByName(name) ?? null
    return {
      body: get("body"),
      head: get("head"),
      armL: get("arm_left"),
      armR: get("arm_right"),
      foreL: get("forearm_left"),
      foreR: get("forearm_right"),
      eyes: [get("eye_left"), get("eye_right")],
      mouth: get("mouth"),
      antenna: get("antenna"),
    }
  }, [scene])

  useFrame((state, delta) => driveDung({ ...parts, root: root.current }, rig, state.clock.elapsedTime, delta))

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation()
        onPoke()
      }}
      onPointerOver={() => {
        rig.hovered = true
        document.body.style.cursor = "pointer"
      }}
      onPointerOut={() => {
        rig.hovered = false
        document.body.style.cursor = ""
      }}
    >
      <group scale={fit.scale} position={[0, fit.y, 0]}>
        <primitive object={scene} />
      </group>
    </group>
  )
}

if (mascot.modelUrl) useGLTF.preload(mascot.modelUrl)
