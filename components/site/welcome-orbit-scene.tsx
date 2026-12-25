"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useTexture } from "@react-three/drei"
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react"
import { Color, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, InstancedMesh, Matrix4, type Texture } from "three"
import { advanceMotion, arcAngle, arcLayout, type ArcLayout, type OrbitMotion, photoIndex, welcomeCamera, welcomeBands, welcomePhotos } from "@/lib/welcome"

// Cover-fit each photo inside a rounded frame.
const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`
const fragmentShader = `
  uniform sampler2D photo;
  uniform float photoAspect;
  uniform float cardAspect;

  uniform vec3 edgeColor;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(cardAspect, 1.0);
    vec2 q = abs(p) - vec2(cardAspect * 0.5 - 0.045, 0.455);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.045;
    float mask = 1.0 - smoothstep(-0.006, 0.0, d);
    if (mask < 0.5) discard;
    vec2 imageUv = vUv;
    if (photoAspect < cardAspect) imageUv.y = (vUv.y - 0.5) * photoAspect / cardAspect + 0.5;
    else imageUv.x = (vUv.x - 0.5) * cardAspect / photoAspect + 0.5;
    vec3 color = texture2D(photo, imageUv).rgb;
    float edge = smoothstep(-0.014, -0.006, d);
    gl_FragColor = vec4(mix(color, edgeColor, edge), mask);
    #include <colorspace_fragment>
  }
`

function configurePhoto(texture: Texture) {
  if (texture.colorSpace !== SRGBColorSpace) {
    texture.colorSpace = SRGBColorSpace
    texture.needsUpdate = true
  }
}

class SceneBoundary extends Component<{ children: ReactNode; onError?: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError?.() }
  render() { return this.state.failed ? null : this.props.children }
}

// Bend a single shared plane about Y. Retain the original UVs along the arc.
function curvedPlane({ span, radius, cardHeight }: ArcLayout) {
  const plane = new PlaneGeometry(1, cardHeight, welcomeCamera.segments, 1)
  const positions = plane.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const angle = positions.getX(i) * span
    positions.setXYZ(i, radius * Math.sin(angle), positions.getY(i), -radius * Math.cos(angle))
  }
  positions.needsUpdate = true
  plane.computeVertexNormals()
  plane.computeBoundingSphere()
  return plane
}

// One batch per unique texture. Every slot keeps its layer, angle and photo.
function Bands({ onReady, motion }: { onReady: () => void; motion: OrbitMotion }) {
  const { size, camera } = useThree()
  const mobile = size.width < 640 || size.height >= size.width
  const layout = useMemo(() => arcLayout(mobile), [mobile])
  const geometry = useMemo(() => curvedPlane(layout), [layout])
  useEffect(() => () => geometry.dispose(), [geometry])
  const photos = useTexture(Array.from(welcomePhotos))
  const aspect = size.width / size.height
  const height = 2 * layout.radius * layout.farScale / aspect
  const batches = useRef<Array<InstancedMesh | null>>([])
  const ready = useRef(false)
  const matrix = useMemo(() => new Matrix4(), [])
  const slots = useMemo(() => {
    const groups = welcomePhotos.map(() => [] as { angle: number; y: number }[])
    welcomeBands.forEach((band, layer) => {
      for (let index = 0; index < layout.count; index++) {
        groups[photoIndex(index, layer)].push({
          angle: (index + band.phase) * layout.step,
          y: band.height,
        })
      }
    })
    return groups
  }, [layout])

  const materials = useMemo(() => {
    const edgeColor = new Color(getComputedStyle(document.documentElement).getPropertyValue("--welcome-ice").trim() || "#dbffff")
    return photos.map((photo) => {
      configurePhoto(photo)
      const image = photo.image as HTMLImageElement
      return {
        photo: { value: photo },
        cardAspect: { value: layout.span * layout.radius / (height * layout.cardHeight) },
        photoAspect: { value: image.width / image.height },
        edgeColor: { value: edgeColor },
      }
    })
  }, [photos, layout, height])

  useLayoutEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.position.z = layout.distance
      camera.fov = 2 * Math.atan(layout.radius / (layout.distance * aspect)) * 180 / Math.PI
      camera.updateProjectionMatrix()
    }
  }, [aspect, camera, layout])

  // The HTML preview owns the clock until the entire first frame has rendered.
  useFrame(({ gl, scene, camera }, delta) => {
    if (ready.current) advanceMotion(motion, delta)
    for (let i = 0; i < slots.length; i++) {
      const batch = batches.current[i]
      if (!batch) return
      let visible = 0
      for (const slot of slots[i]) {
        const angle = arcAngle(slot.angle + motion.turn, layout)
        if (Math.abs(angle) >= Math.PI / 2 + layout.span / 2) continue
        matrix.makeRotationY(-angle)
        matrix.setPosition(0, slot.y, 0)
        batch.setMatrixAt(visible++, matrix)
      }
      batch.count = visible
      batch.instanceMatrix.needsUpdate = true
    }
    gl.render(scene, camera)
    if (!ready.current) {
      ready.current = true
      onReady()
    }
  }, 1)

  return (
    <group scale-y={height}>
      {slots.map((group, index) => (
        <instancedMesh
          key={index}
          ref={(mesh) => { batches.current[index] = mesh }}
          args={[geometry, undefined, group.length]}
          frustumCulled={false}
        >
          <shaderMaterial uniforms={materials[index]} vertexShader={vertexShader} fragmentShader={fragmentShader} />
        </instancedMesh>
      ))}
    </group>
  )
}

export default function WelcomeOrbitScene({ onReady, onError, motion, paused }: { paused: boolean; motion: OrbitMotion; onReady: () => void; onError: () => void }) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const element = canvas.current
    const lost = (event: Event) => { event.preventDefault(); onError() }
    element?.addEventListener("webglcontextlost", lost)
    return () => element?.removeEventListener("webglcontextlost", lost)
  }, [onError])
  return (
    <SceneBoundary onError={onError}>
      <Canvas ref={canvas} camera={{ position: [0, 0, welcomeCamera.distance], near: 0.01, far: 10 }} frameloop={paused ? "never" : "always"} dpr={1} gl={{ alpha: true, antialias: false, powerPreference: "low-power" }} fallback={null}>
        <Suspense fallback={null}>
          <Bands onReady={onReady} motion={motion} />
        </Suspense>
      </Canvas>
    </SceneBoundary>
  )
}
