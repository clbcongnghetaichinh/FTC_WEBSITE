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
export const welcomeCamera = { radius: 1, distance: 0.86, mobileDistance: 1.85, segments: 16 }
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
  { height: 0.335, phase: 0.21 },
  { height: 0, phase: 0.59 },
  { height: -0.335, phase: 0.84 },
] as const

export function arcLayout(mobile: boolean) {
  const { radius } = welcomeCamera
  const distance = mobile ? welcomeCamera.mobileDistance : welcomeCamera.distance
  const step = mobile ? 0.86 : 0.51
  const span = step * 0.91
  // Add a full card outside each end so recycling happens behind the viewport edge.
  const count = Math.ceil(Math.PI / step) + 2
  const cardHeight = mobile ? 0.16 : 0.235
  const farScale = (distance + radius) / distance
  return { radius, distance, step, span, count, period: step * count, cardHeight, farScale }
}

export type ArcLayout = ReturnType<typeof arcLayout>

export function arcAngle(offset: number, layout: ArcLayout) {
  const { period } = layout
  return offset - period * Math.floor(offset / period + 0.5)
}

export function photoIndex(index: number, layer: number) {
  return (index + layer * 2 + Math.floor(index / welcomePhotos.length)) % welcomePhotos.length
}

// Local FTC activity photos.
export const welcomePhotos = [
  "/welcome/large-group-fintech-community-meeting.webp",
  "/welcome/fintech-hackathon-trophy-award-ceremony.webp",
  "/welcome/international-fintech-conference-speakers-stage.webp",
  "/welcome/ai-finance-competition-award-ceremony.webp",
  "/welcome/partnership-certificate-fintech-vietnam.webp",
] as const
