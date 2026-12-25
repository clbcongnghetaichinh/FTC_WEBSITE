"use client"

import Image from "next/image"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { WELCOME_STORAGE_KEY, welcome } from "@/lib/welcome"

/**
 * Runs before the page paints: marks <html> when the intro was already seen this session,
 * so CSS hides the overlay right away instead of flashing it.
 */
export function WelcomeBootScript() {
  if (!welcome.enabled || welcome.showOnce === "always") return null
  const code = `try{if(sessionStorage.getItem(${JSON.stringify(WELCOME_STORAGE_KEY)}))document.documentElement.dataset.welcomeSeen="1"}catch(e){}`
  return <script dangerouslySetInnerHTML={{ __html: code }} />
}

// Pages that skip the intro: the blank design page should open straight onto blank paper.
const NO_WELCOME = ["/thiet-ke"]

export function WelcomeScreen() {
  const [phase, setPhase] = useState<"shown" | "leaving" | "gone">("shown")
  const pathname = usePathname() ?? ""
  const skip = NO_WELCOME.some((p) => pathname.startsWith(p))

  const dismiss = useCallback(() => {
    setPhase((p) => (p === "shown" ? "leaving" : p))
  }, [])

  useEffect(() => {
    if (!welcome.enabled || skip) return
    if (document.documentElement.dataset.welcomeSeen) {
      setPhase("gone")
      return
    }
    try {
      sessionStorage.setItem(WELCOME_STORAGE_KEY, "1")
    } catch {}
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Short on purpose: the page underneath is already usable, and Dung's 2D drawing covers
    // the time his 3D model takes to load.
    const timer = window.setTimeout(dismiss, reduce ? 600 : welcome.durationMs)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismiss()
    window.addEventListener("keydown", onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("keydown", onKey)
    }
  }, [dismiss, skip])

  useEffect(() => {
    if (phase !== "leaving") return
    const t = window.setTimeout(() => setPhase("gone"), 200)
    return () => window.clearTimeout(t)
  }, [phase])

  if (!welcome.enabled || skip || phase === "gone") return null

  return (
    <div
      className="ftc-site ftc-dark ftc-welcome ftc-grid fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-ftc-navy text-ftc-ink"
      data-phase={phase}
      role="dialog"
      aria-label={welcome.title}
      onClick={dismiss}
    >
      <div className="ftc-welcome-logo">
        <Image src="/ftc-logo.png" alt="" width={88} height={88} priority className="rounded-full bg-white ring-2 ring-ftc-accent/50 ring-offset-4 ring-offset-ftc-navy" />
      </div>
      <p className="ftc-welcome-sub mt-6 font-mono text-sm text-ftc-primary" aria-hidden>
        &gt; ftc.init()
      </p>
      <h1 className="ftc-welcome-title mt-2 text-center font-mono text-4xl font-bold text-ftc-ink sm:text-6xl">
        <span className="text-ftc-accent" aria-hidden>
          &gt;{" "}
        </span>
        {welcome.title.split(" ").map((word, i) => (
          <span key={i} className="ftc-welcome-word" style={{ animationDelay: `${100 + i * 70}ms` }}>
            {word}
            {" "}
          </span>
        ))}
        <span className="ftc-cursor text-ftc-accent" aria-hidden>
          _
        </span>
      </h1>
      <p className="ftc-welcome-sub mt-3 text-center text-base text-ftc-muted">{welcome.subtitle}</p>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          dismiss()
        }}
        className="absolute bottom-8 min-h-11 rounded-ftc-sm border border-ftc-border px-5 font-mono text-sm font-bold text-ftc-muted hover:text-ftc-ink"
      >
        Bỏ qua
      </button>
    </div>
  )
}
