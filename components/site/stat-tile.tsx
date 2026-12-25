"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// useLayoutEffect warns during server rendering; fall back to useEffect there.
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

/** Splits "~2.000", "3.000+" or "52" into prefix, number and suffix (Vietnamese dot thousands). */
function parse(value: string) {
  const m = value.match(/^(\D*)([\d.]+)(\D*)$/)
  if (!m) return null
  return { prefix: m[1], number: Number(m[2].replace(/\./g, "")), suffix: m[3] }
}

const format = (n: number) => n.toLocaleString("vi-VN")

/** Counts from 0 up to the value when it scrolls into view. Shows the final value without motion. */
function CountUp({ value }: { value: string }) {
  const parts = parse(value)
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(value)

  useIsoLayoutEffect(() => {
    if (!parts || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const el = ref.current
    if (!el) return
    setShown(`${parts.prefix}0${parts.suffix}`)
    let raf = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const k = Math.min(1, (now - start) / 1200)
          const eased = 1 - Math.pow(1 - k, 3)
          setShown(`${parts.prefix}${format(Math.round(parts.number * eased))}${parts.suffix}`)
          if (k < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
    // Runs once per value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <span ref={ref}>
      {/* Screen readers get the real value straight away. */}
      <span aria-hidden>{shown}</span>
      <span className="sr-only">{value}</span>
    </span>
  )
}

/** Dashboard-style number tile: mono label, big counting number, small rising mark. */
export function StatTile({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse rounded-ftc-card border border-ftc-line bg-ftc-surface/80 p-4 backdrop-blur-sm",
        className,
      )}
    >
      <dt className="mt-1 text-sm text-ftc-muted">{label}</dt>
      <dd className="flex items-baseline gap-2 font-mono text-2xl font-bold tabular-nums text-ftc-ink lg:text-3xl">
        <CountUp value={value} />
        <span className="text-xs text-ftc-up" aria-hidden>
          ▲
        </span>
      </dd>
    </div>
  )
}
