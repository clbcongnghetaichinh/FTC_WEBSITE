// Settings for the "Welcome to FTC" intro shown when someone opens the site.
export const welcome = {
  enabled: true,
  title: "Welcome to FTC",
  subtitle: "Câu lạc bộ Công nghệ Tài chính – UEL",
  exitDurationMs: 350,
  // "session": once per browser tab session; "always": on every full page load.
  showOnce: "session" as "session" | "always",
}

export const WELCOME_STORAGE_KEY = "ftc-welcome-seen"

// Camera looks down -Z into the inside of a vertical half-cylinder.
export const welcomeCamera = { radius: 1, distance: 1.32, mobileDistance: 2.45, segments: 32 }
export const welcomeControl = { mouse: 0.94, swipe: 1.22, damping: 11, speed: 0.074 }
export type OrbitMotion = { target: number; turn: number }

export function advanceMotion(motion: OrbitMotion, delta: number) {
  const dt = Math.min(delta, 0.08)
  const travel = welcomeControl.speed * dt
  motion.target += travel
  motion.turn += travel
  motion.turn += (motion.target - motion.turn) * (1 - Math.exp(-welcomeControl.damping * dt))
}

// Height is a fraction of the visible height at the back of the cylinder.
export const welcomeBands = [
  { height: 0.277, phase: -3, direction: 1 },
  { height: 0, phase: -3, direction: -1 },
  { height: -0.277, phase: -3, direction: 1 },
] as const

export function arcLayout(mobile: boolean) {
  const { radius } = welcomeCamera
  const distance = mobile ? welcomeCamera.mobileDistance : welcomeCamera.distance
  const step = mobile ? 0.63 : 0.62
  const span = step * 0.91
  // Add a full card outside each end so recycling happens behind the viewport edge.
  const count = welcomePhotos.length + 2
  const cardHeight = mobile ? 0.124 : 0.208
  const farScale = (distance + radius) / distance
  return { radius, distance, step, span, count, period: step * count, cardHeight, farScale }
}

export type ArcLayout = ReturnType<typeof arcLayout>

export function arcAngle(offset: number, layout: ArcLayout) {
  const { period } = layout
  return offset - period * Math.floor(offset / period + 0.5)
}

// Opening order: 2, 3, 1, 4, 5. The banner and poster retain their original ratios.
// Focus is measured from the top, matching CSS object-position.
export const welcomeFrames = [
  { src: "/welcome/attacker-2026.webp", wide: 850 / 323, narrow: 850 / 323, focus: 0.5 },
  { src: "/welcome/yuanta-gen-z.webp", wide: 1.36, narrow: 0.85, focus: 0.65 },
  { src: "/welcome/ftc-members.webp", wide: 1.45, narrow: 0.92, focus: 0.53 },
  { src: "/welcome/digital-finance.webp", wide: 1.38, narrow: 0.85, focus: 0.5 },
  { src: "/welcome/ftc-achievement.webp", wide: 1, narrow: 1, focus: 0.5 },
] as const

export const welcomePhotos = welcomeFrames.map(frame => frame.src)

export function photoIndex(index: number) {
  return (index - 1 + welcomePhotos.length) % welcomePhotos.length
}
