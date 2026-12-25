"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

const DungScene = dynamic(() => import("./dung-scene"), { ssr: false })

function canUse3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false
  try {
    return !!document.createElement("canvas").getContext("webgl2")
  } catch {
    return false
  }
}

/** A see-through layer over the page where Dung lives. Falls back to the 2D drawing. */
export function DungStage() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (canUse3D()) setOn(true)
    else window.dispatchEvent(new Event("dung:skip"))
  }, [])
  if (!on) return null
  return (
    <div data-dung-stage aria-hidden className="pointer-events-none fixed inset-0 z-30">
      <DungScene />
    </div>
  )
}
