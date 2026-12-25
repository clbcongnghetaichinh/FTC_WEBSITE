"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useTexture } from "@react-three/drei"
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react"
import { Color, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, InstancedMesh, Matrix4, type ShaderMaterial, type Texture } from "three"
import { advanceMotion, arcAngle, arcLayout, type ArcLayout, type OrbitMotion, photoIndex, welcomeCamera, welcomeBands, welcomeFrames, welcomePhotos } from "@/lib/welcome"

// Rim width and channel offsets are measured in canvas pixels.
const glass = { rimWidth: 3.2, dispersion: 1.35 }
const ripple = { speed: 2.8, intensity: 0.52, spread: 1.42 }

// Project a patch of background around each card's center. Overlapping patches
// blend behind the opaque photos, using the same camera and a single draw.
const rippleVertex = `
  varying vec2 vPoint;
  varying float vPhase;
  varying float vDirection;
  varying float vFade;
  void main() {
    vec4 center = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 clip = projectionMatrix * center;
    vPoint = uv * 2.0 - 1.0;
    vDirection = instanceMatrix[3].y == 0.0 ? -1.0 : 1.0;
    vPhase = instanceMatrix[2].x + instanceMatrix[3].y * 4.0;
    vFade = 1.0 - smoothstep(0.93, 1.42, abs(clip.x / clip.w));
    // Keep the projected footprint but put every ripple behind all three bands.
    gl_Position = vec4(clip.xy, clip.w * 0.9999, clip.w);
    gl_Position.xy += (projectionMatrix * vec4(position.xy, 0.0, 0.0)).xy;
  }
`

const rippleFragment = `
  uniform float time;
  uniform float velocity;
  uniform float intensity;
  varying float vDirection;
  varying vec2 vPoint;
  varying float vPhase;
  varying float vFade;
  void main() {
    // Offset the wake against the actual travel, including pointer reversals.
    vec2 p = vPoint;
    p.x += vDirection * velocity * (1.0 - abs(p.x)) * 0.32;
    float dist = length(p);
    float falloff = 1.0 - smoothstep(0.36, 1.0, dist);
    float wave = sin(15.0 * dist - time + vPhase);
    vec3 crest = vec3(0.86, 1.0, 1.0);
    vec3 trough = vec3(0.23, 0.17, 0.91);
    float alpha = intensity * vFade * falloff * (0.24 + 0.76 * abs(wave));
    gl_FragColor = vec4(mix(trough, crest, wave * 0.5 + 0.5), alpha);
    #include <colorspace_fragment>
  }
`

const vertexShader = `
  uniform float halfSpan;
  uniform float radius;
  uniform float sideBend;
  varying vec2 vUv;
  varying vec2 vGlass;
  void main() {
    vUv = uv;
    vec3 vertex = position;
    float bend = halfSpan;
    float r = radius;
    // Only the middle band has zero elevation. Keep both ends of its chord
    // fixed while reducing the local cylinder radius towards the viewport sides.
    if (instanceMatrix[3].y == 0.0) {
      float side = smoothstep(0.05, 1.0, abs(instanceMatrix[2].x));
      bend = mix(halfSpan, sideBend, side);
      r = radius * sin(halfSpan) / sin(bend);
    }
    float theta = (uv.x * 2.0 - 1.0) * bend;
    vec3 inward = vec3(-sin(theta), 0.0, cos(theta));
    vertex.x = r * sin(theta);
    vertex.z = -radius * cos(halfSpan) - r * (cos(theta) - cos(bend));

    mat4 view = modelViewMatrix * instanceMatrix;
    vec4 eyePosition = view * vec4(vertex, 1.0);
    vec4 clip = projectionMatrix * eyePosition;
    // The inward cylinder normal turns across the card, including its rounded rim.
    vec3 n = normalize(mat3(view) * inward);
    vec3 ray = normalize(eyePosition.xyz);
    float grazing = 1.0 - abs(dot(n, ray));
    float side = smoothstep(0.32, 0.98, abs(clip.x / clip.w));
    vGlass = vec2(reflect(ray, n).x, max(side, grazing * 0.75));
    gl_Position = clip;
  }
`
const fragmentShader = `
  uniform sampler2D photo;
  uniform float photoAspect;
  uniform float focusY;
  uniform float cardAspect;

  uniform vec3 edgeColor;
  uniform float rimWidth;
  uniform float dispersion;
  varying vec2 vGlass;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(cardAspect, 1.0);
    vec2 q = abs(p) - vec2(cardAspect * 0.5 - 0.045, 0.455);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.045;
    float mask = 1.0 - smoothstep(-0.006, 0.0, d);
    float pixel = max(fwidth(d), 0.0001);
    if (mask < 0.5) discard;
    vec2 fit = min(vec2(1.0), vec2(cardAspect / photoAspect, photoAspect / cardAspect));
    vec2 imageUv = vUv * fit + (1.0 - fit) * vec2(0.5, 1.0 - focusY);
    vec3 color = texture2D(photo, imageUv).rgb;
    float strength = vGlass.y;
    vec3 cyan = vec3(0.12, 0.88, 1.0);
    vec3 violet = vec3(0.65, 0.52, 1.0);
    // Offset the samples along the normal of the same rounded contour.
    float rim = 1.0 - smoothstep(0.0, rimWidth * pixel, -d);
    if (rim > 0.0) {
      vec2 outward = max(q, 0.0);
      if (q.x <= 0.0 && q.y <= 0.0) outward = q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec2 normalUv = normalize(outward) * sign(p) / vec2(cardAspect, 1.0);
      vec2 offset = normalUv * fit * pixel * dispersion * strength;
      vec3 split = vec3(texture2D(photo, imageUv - offset).r, color.g, texture2D(photo, imageUv + offset).b);
      vec3 tint = mix(cyan, violet, smoothstep(0.25, 0.85, -d / (rimWidth * pixel)));
      color = mix(color, split, rim * strength * 0.78);
      color = mix(color, tint, rim * strength * 0.48);
    }
    float edge = smoothstep(-1.35 * pixel, -0.35 * pixel, d);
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
  const photos = useTexture(welcomePhotos)
  const aspect = size.width / size.height
  const height = 2 * layout.radius * layout.farScale / aspect
  // Each texture batch scales only in Y, preserving the common cylinder and slot angles.
  const cardHeights = useMemo(() => welcomeFrames.map(frame =>
    Math.min(layout.cardHeight, layout.span * layout.radius / (height * (mobile ? frame.narrow : frame.wide)))
  ), [height, layout, mobile])
  const batches = useRef<Array<InstancedMesh<PlaneGeometry, ShaderMaterial> | null>>([])
  const waves = useRef<InstancedMesh<PlaneGeometry, ShaderMaterial>>(null)
  const wake = useMemo(() => ({
    time: { value: 0 },
    velocity: { value: 0 },
    intensity: { value: ripple.intensity },
  }), [])
  const ready = useRef(false)
  const matrix = useMemo(() => new Matrix4(), [])
  const slots = useMemo(() => {
    const groups = welcomePhotos.map(() => [] as { angle: number; y: number; direction: number }[])
    welcomeBands.forEach((band) => {
      for (let index = 0; index < layout.count; index++) {
        groups[photoIndex(index)].push({
          angle: (index + band.phase) * layout.step,
          y: band.height,
          direction: band.direction,
        })
      }
    })
    return groups
  }, [layout])

  const materials = useMemo(() => {
    const edgeColor = new Color(getComputedStyle(document.documentElement).getPropertyValue("--welcome-ice").trim() || "#dbffff")
    return photos.map((photo, index) => {
      configurePhoto(photo)
      const image = photo.image as HTMLImageElement
      return {
        rimWidth: { value: glass.rimWidth },
        dispersion: { value: glass.dispersion },
        halfSpan: { value: layout.span / 2 },
        radius: { value: layout.radius },
        sideBend: { value: mobile ? 0.81 : 0.72 },
        photo: { value: photo },
        cardAspect: { value: layout.span * layout.radius / (height * cardHeights[index]) },
        focusY: { value: welcomeFrames[index].focus },
        photoAspect: { value: image.width / image.height },
        edgeColor: { value: edgeColor },
      }
    })
  }, [photos, layout, height, mobile, cardHeights])

  useLayoutEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.position.z = layout.distance
      camera.fov = 2 * Math.atan(layout.radius / (layout.distance * aspect)) * 180 / Math.PI
      camera.updateProjectionMatrix()
    }
  }, [aspect, camera, layout])

  // The HTML preview owns the clock until the entire first frame has rendered.
  useFrame(({ gl, scene, camera }, delta) => {
    const background = waves.current
    if (!background) return
    const uniforms = background.material.uniforms
    const previous = motion.turn
    if (ready.current) advanceMotion(motion, delta)
    const dt = Math.min(delta, 0.08)
    const speed = (motion.turn - previous) / Math.max(dt, 0.001)
    uniforms.time.value += dt * ripple.speed
    uniforms.velocity.value += (Math.tanh(speed * 3) - uniforms.velocity.value) * (1 - Math.exp(-7 * dt))
    let sources = 0
    for (let i = 0; i < slots.length; i++) {
      const batch = batches.current[i]
      if (!batch) return
      let visible = 0
      for (const slot of slots[i]) {
        const angle = arcAngle(slot.angle + slot.direction * motion.turn, layout)
        if (Math.abs(angle) >= Math.PI / 2 + layout.span / 2) continue
        matrix.makeRotationY(-angle)
        // Rotation is around Y only. Scale the vertical basis without moving the card center.
        matrix.elements[5] = cardHeights[i] / layout.cardHeight
        matrix.setPosition(0, slot.y, 0)
        batch.setMatrixAt(visible++, matrix)
        matrix.setPosition(layout.radius * Math.sin(angle), slot.y, -layout.radius * Math.cos(angle))
        background.setMatrixAt(sources++, matrix)
      }
      batch.count = visible
      batch.instanceMatrix.needsUpdate = true
    }
    background.count = sources
    background.instanceMatrix.needsUpdate = true
    gl.render(scene, camera)
    if (!ready.current) {
      ready.current = true
      onReady()
    }
  }, 1)

  return (
    <group scale-y={height}>
      <instancedMesh
        ref={waves}
        args={[undefined, undefined, layout.count * welcomeBands.length]}
        frustumCulled={false}
      >
        <planeGeometry args={[layout.radius * layout.span * 2.25, layout.cardHeight * 2 * ripple.spread]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={wake}
          vertexShader={rippleVertex}
          fragmentShader={rippleFragment}
        />
      </instancedMesh>
      {slots.map((group, index) => (
        <instancedMesh
          key={index}
          ref={(mesh) => { batches.current[index] = mesh as InstancedMesh<PlaneGeometry, ShaderMaterial> | null }}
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
