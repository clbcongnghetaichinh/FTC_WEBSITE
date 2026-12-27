"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Component, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"
import { WELCOME_STORAGE_KEY, advanceMotion, type OrbitMotion, welcomeControl, welcome, photoIndex, arcLayout, arcAngle, type ArcLayout, welcomeBands, welcomeFrames } from "@/lib/welcome"

const WelcomeOrbitScene = dynamic(() => import("./welcome-orbit-scene"), { ssr: false, loading: () => null })

/** Hide a previously seen intro before first paint, including when JS hydrates slowly. */
export function WelcomeBootScript() {
  if (!welcome.enabled || welcome.showOnce === "always") return null
  const code = `try{if(sessionStorage.getItem(${JSON.stringify(WELCOME_STORAGE_KEY)}))document.documentElement.dataset.welcomeSeen="1"}catch(e){}`
  return <script dangerouslySetInnerHTML={{ __html: code }} />
}

const NO_WELCOME = ["/thiet-ke"]

// Also catches a failed dynamic chunk; the static intro and skip control remain usable.
class SceneLoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

// CSS perspective is measured from the cylinder axis, not from the back wall.
// Both renderers use the same angles, offsets and world-space card dimensions.
function previewStyle(layout: ArcLayout, prefix: string) {
  return {
    [prefix + "eye"]: layout.distance * 50 + "vw",
    [prefix + "width"]: layout.radius * layout.span * 50 + "vw",
    [prefix + "height"]: layout.cardHeight * layout.farScale * 100 + "vh",
  }
}

const desktopArc = arcLayout(false)
const mobileArc = arcLayout(true)
const previewSize = {
  ...previewStyle(desktopArc, "--desktop-"),
  ...previewStyle(mobileArc, "--mobile-"),
} as CSSProperties

function StaticPhotos({ moving, motion }: { moving: boolean; motion: OrbitMotion }) {
  const preview = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!moving || !preview.current) return
    const cards = Array.from(preview.current.querySelectorAll<HTMLElement>(".ftc-welcome-photo"), (card) => ({
      card,
      index: Number(card.dataset.index),
      band: welcomeBands[Number(card.dataset.layer)],
    }))
    const portrait = matchMedia("(max-width: 639px), (orientation: portrait)")
    let frame: number
    let previous = performance.now()
    function advance(now: number) {
      const mobile = portrait.matches
      const layout = mobile ? mobileArc : desktopArc
      advanceMotion(motion, Math.max(0, now - previous) / 1000)
      previous = now
      for (const { card, index, band } of cards) {
        if (index >= layout.count) continue
        const angle = arcAngle((index + band.phase) * layout.step + band.direction * motion.turn, layout)
        card.style.setProperty("--angle", -angle + "rad")
      }
      frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [moving, motion])

  return (
    <div ref={preview} className="ftc-welcome-still" style={previewSize}>
      {welcomeBands.map((band, layer) =>
        Array.from({ length: desktopArc.count }, (_, index) => {
          const slot = index + band.phase
          const frame = welcomeFrames[photoIndex(index)]
          return (
            <div
              key={layer + "-" + index}
              className="ftc-welcome-photo"
              data-layer={layer}
              data-index={index}
              style={{
                "--wide-ratio": frame.wide,
                "--narrow-ratio": frame.narrow,
                "--focus-y": frame.focus * 100 + "%",
                "--desktop-angle": -arcAngle(slot * desktopArc.step, desktopArc) + "rad",
                "--mobile-angle": -arcAngle(slot * mobileArc.step, mobileArc) + "rad",
                "--desktop-top": 50 - band.height * desktopArc.farScale * 100 + "%",
                "--mobile-top": 50 - band.height * mobileArc.farScale * 100 + "%",
              } as CSSProperties}
            >
              <Image src={frame.src} alt="" fill unoptimized loading="eager" crossOrigin="anonymous" className="ftc-welcome-photo-image" />
            </div>
          )
        }),
      )}
    </div>
  )
}

// Use one continuous baseline per line so kerning and Vietnamese accents stay intact.
function CurvedLine({ children, width, bend }: { children: string; width: number; bend: number }) {
  const id = useId()
  const height = 140 + Math.abs(bend)
  const baseline = 100 + Math.max(0, -bend)
  return (
    <svg width={width / 100 + "em"} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
      <defs>
        <path id={id} d={`M0 ${baseline} Q${width / 2} ${baseline + bend * 2} ${width} ${baseline}`} />
      </defs>
      <text fontSize="100" fill="currentColor" textAnchor="middle">
        <textPath href={`#${id}`} startOffset="50%">{children}</textPath>
      </text>
    </svg>
  )
}

// Project the letters onto the inside of a cylinder, sharing one vanishing point.
function RecessedTitle({ title }: { title: string }) {
  const line = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const row = line.current
    if (!row) return
    const observer = new ResizeObserver(() => {
      const em = parseFloat(getComputedStyle(row).fontSize)
      const radius = 3.6
      const middle = row.offsetWidth / 2
      // Read untransformed glyph widths first: W and l occupy different arc lengths.
      const glyphs = Array.from(row.querySelectorAll("span"), (glyph) => {
        const x = (glyph.offsetLeft + glyph.offsetWidth / 2 - middle) / em
        return { glyph, x }
      })
      for (const { glyph, x } of glyphs) {
        const angle = x / radius
        const shift = radius * Math.sin(angle) - x
        const depth = radius * (1 - Math.cos(angle)) - 1.95
        glyph.style.transform = `translate3d(${shift}em, 0, ${depth}em) rotateY(${-angle}rad)`
      }
    })
    observer.observe(row)
    return () => observer.disconnect()
  }, [title])

  return (
    <span ref={line} className="ftc-title-depth" aria-hidden="true">
      {Array.from(title, (letter, i) => <span key={i}>{letter}</span>)}
    </span>
  )
}

export function WelcomeScreen() {
  const [phase, setPhase] = useState<"shown" | "leaving" | "gone">("shown")
  const [animateScene, setAnimateScene] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const motion = useRef<OrbitMotion>({ target: 0, turn: 0 })
  const pointer = useRef<{ id: number; x: number } | null>(null)
  function startPointer(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || skipButton.current?.contains(event.target as Node)) return
    pointer.current = { id: event.pointerId, x: event.clientX }
    if (event.pointerType !== "mouse") event.currentTarget.setPointerCapture(event.pointerId)
  }
  function movePointer(event: PointerEvent<HTMLDivElement>) {
    if (!animateScene || !event.isPrimary) return
    const last = pointer.current
    if (!last || last.id !== event.pointerId) {
      if (event.pointerType === "mouse") startPointer(event)
      return
    }
    const dx = event.clientX - last.x
    if (!dx) return
    last.x = event.clientX
    const state = motion.current
    const sensitivity = event.pointerType === "mouse" ? welcomeControl.mouse : welcomeControl.swipe
    // Cancel residual travel immediately on direction reversal.
    if ((state.target - state.turn) * dx < 0) state.target = state.turn
    state.target += dx / event.currentTarget.clientWidth * sensitivity
  }
  function endPointer() {
    pointer.current = null
  }
  const skipButton = useRef<HTMLButtonElement>(null)
  const pathname = usePathname() ?? ""
  const skip = NO_WELCOME.some((p) => pathname.startsWith(p))
  function dismiss() {
    if (phase !== "shown") return
    try { sessionStorage.setItem(WELCOME_STORAGE_KEY, "1") } catch {}
    setPhase("leaving")
  }
  const onSceneReady = useCallback(() => setSceneReady(true), [])
  const onSceneError = useCallback(() => { setSceneReady(false); setAnimateScene(false) }, [])

  useEffect(() => {
    if (!welcome.enabled || skip || phase === "gone") return
    if (welcome.showOnce === "session" && document.documentElement.dataset.welcomeSeen) {
      setPhase("gone")
      return
    }
    const page = document.getElementById("ftc-page")
    if (page) page.inert = true
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    skipButton.current?.focus({ preventScroll: true })
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    const updateMotion = () => {
      cancelAnimationFrame(frame)
      if (media.matches) {
        setAnimateScene(false)
        setSceneReady(false)
        return
      }
      // Leave the first paint to the HTML controls and the decoded preview.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setAnimateScene("WebGL2RenderingContext" in window))
      })
    }
    // A browser may expose the constructor even if the GPU rejects the context.
    const gallery = skipButton.current?.parentElement?.querySelector(".ftc-welcome-canvas")
    gallery?.addEventListener("webglcontextcreationerror", onSceneError, true)
    updateMotion()
    media.addEventListener("change", updateMotion)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab") { event.preventDefault(); skipButton.current?.focus() }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      gallery?.removeEventListener("webglcontextcreationerror", onSceneError, true)
      if (page) page.inert = false
      cancelAnimationFrame(frame)
      media.removeEventListener("change", updateMotion)
      window.removeEventListener("keydown", onKey)
      if (document.activeElement === skipButton.current) previousFocus?.focus({ preventScroll: true })
    }
  }, [skip, phase === "gone", onSceneError])

  useEffect(() => {
    if (phase !== "leaving") return
    const timer = window.setTimeout(() => setPhase("gone"), welcome.exitDurationMs)
    return () => window.clearTimeout(timer)
  }, [phase])

  if (!welcome.enabled || skip || phase === "gone") return null

  return (
    <div className="ftc-site ftc-dark ftc-welcome" onPointerEnter={startPointer} onPointerDown={startPointer} onPointerMove={movePointer} onPointerLeave={endPointer} onPointerCancel={endPointer} onPointerUp={endPointer} data-phase={phase} data-scene-ready={sceneReady} role="dialog" aria-modal="true" aria-labelledby="ftc-welcome-title" aria-describedby="ftc-welcome-subtitle" style={{ "--welcome-exit": `${welcome.exitDurationMs}ms` } as CSSProperties}>
      <div className="ftc-welcome-gallery" aria-hidden="true">
        {!sceneReady && <div className="ftc-welcome-fallback"><StaticPhotos motion={motion.current} moving={animateScene && phase === "shown"} /></div>}
        <div className="ftc-welcome-canvas">
          {animateScene && <SceneLoadBoundary><WelcomeOrbitScene paused={phase !== "shown"} motion={motion.current} onReady={onSceneReady} onError={onSceneError} /></SceneLoadBoundary>}
        </div>
      </div>
      <div className="ftc-welcome-center">
        <Image src="/ftc-logo.png" alt="" width={88} height={88} priority decoding="sync" className="ftc-welcome-logo" />
        <p className="ftc-welcome-eyebrow">
          <span className="sr-only">FINANCIAL TECHNOLOGY CLUB</span>
          <CurvedLine width={2780} bend={95}>FINANCIAL TECHNOLOGY CLUB</CurvedLine>
        </p>
        <h1 id="ftc-welcome-title" className="ftc-welcome-title">
          <span className="sr-only">{welcome.title}</span>
          <RecessedTitle title={welcome.title} />
        </h1>
        <p id="ftc-welcome-subtitle" className="ftc-welcome-subtitle">
          <span className="sr-only">{welcome.subtitle}</span>
          <CurvedLine width={2040} bend={-68}>{welcome.subtitle}</CurvedLine>
        </p>
      </div>
      <button ref={skipButton} type="button" onClick={dismiss} className="ftc-welcome-skip">
        Bỏ qua <span aria-hidden="true">↗</span>
      </button>
    </div>
  )
}
