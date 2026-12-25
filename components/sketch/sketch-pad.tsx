"use client"

// A small drawing board for sketching page layouts (used on /thiet-ke).
// Everything is stored as shapes, not pixels, so undo/redo and changing the paper size are
// lossless. The sketch is saved in this browser automatically (localStorage).

import { useCallback, useEffect, useRef, useState } from "react"
import type { PointerEvent as ReactPointerEvent } from "react"

type Pt = { x: number; y: number }
type Tool = "pen" | "line" | "rect" | "text" | "eraser"
type Shape =
  | { kind: "pen" | "eraser"; color: string; width: number; points: Pt[] }
  | { kind: "line" | "rect"; color: string; width: number; from: Pt; to: Pt }
  | { kind: "text"; color: string; size: number; at: Pt; text: string }

const PAPERS = [
  { id: "desktop", label: "Máy tính 1280×800", w: 1280, h: 800 },
  { id: "desktop-l", label: "Máy tính 1440×900", w: 1440, h: 900 },
  { id: "tablet", label: "Máy tính bảng 768×1024", w: 768, h: 1024 },
  { id: "phone", label: "Điện thoại 375×812", w: 375, h: 812 },
] as const
type PaperId = (typeof PAPERS)[number]["id"]

const WIDTHS = [
  { label: "Mảnh", value: 2 },
  { label: "Vừa", value: 4 },
  { label: "Đậm", value: 8 },
]

const TOOLS: { id: Tool; label: string; icon: string; key: string }[] = [
  { id: "pen", label: "Bút", icon: "✏️", key: "b" },
  { id: "line", label: "Đường thẳng", icon: "╱", key: "l" },
  { id: "rect", label: "Khung", icon: "▭", key: "r" },
  { id: "text", label: "Chữ", icon: "T", key: "t" },
  { id: "eraser", label: "Tẩy", icon: "🧽", key: "e" },
]

const STORAGE_KEY = "ftc-sketch-v1"
const FONT = "var(--font-body), 'Be Vietnam Pro', system-ui, sans-serif"

type Saved = { paper: PaperId; extraPages: number; shapes: Shape[] }

function drawShape(ctx: CanvasRenderingContext2D, s: Shape) {
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  if (s.kind === "text") {
    ctx.fillStyle = s.color
    ctx.font = `${s.size}px ${getComputedStyle(document.body).fontFamily || "sans-serif"}`
    ctx.textBaseline = "top"
    s.text.split("\n").forEach((line, i) => ctx.fillText(line, s.at.x, s.at.y + i * s.size * 1.25))
    return
  }
  ctx.strokeStyle = s.kind === "eraser" ? "#ffffff" : s.color
  ctx.lineWidth = s.kind === "eraser" ? s.width * 5 : s.width
  ctx.beginPath()
  if (s.kind === "line") {
    ctx.moveTo(s.from.x, s.from.y)
    ctx.lineTo(s.to.x, s.to.y)
  } else if (s.kind === "rect") {
    ctx.rect(Math.min(s.from.x, s.to.x), Math.min(s.from.y, s.to.y), Math.abs(s.to.x - s.from.x), Math.abs(s.to.y - s.from.y))
  } else if (s.kind === "pen" || s.kind === "eraser") {
    const p = s.points
    ctx.moveTo(p[0].x, p[0].y)
    if (p.length === 1) ctx.lineTo(p[0].x + 0.01, p[0].y)
    // Smooth the hand-drawn line through the midpoints between samples.
    for (let i = 1; i < p.length - 1; i++) {
      const mx = (p[i].x + p[i + 1].x) / 2
      const my = (p[i].y + p[i + 1].y) / 2
      ctx.quadraticCurveTo(p[i].x, p[i].y, mx, my)
    }
    if (p.length > 1) ctx.lineTo(p[p.length - 1].x, p[p.length - 1].y)
  }
  ctx.stroke()
}

export function SketchPad() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const drafting = useRef<Shape | null>(null)
  const [tool, setTool] = useState<Tool>("pen")
  const [color, setColor] = useState("#111111")
  const [width, setWidth] = useState(4)
  const [paper, setPaper] = useState<PaperId>("desktop")
  const [extraPages, setExtraPages] = useState(0)
  const [shapes, setShapes] = useState<Shape[]>([])
  // Undo history: earlier and later versions of the whole drawing.
  const [past, setPast] = useState<Shape[][]>([])
  const [future, setFuture] = useState<Shape[][]>([])
  const [draft, setDraft] = useState<Shape | null>(null)
  const [textAt, setTextAt] = useState<Pt | null>(null)
  const [textValue, setTextValue] = useState("")
  const [loaded, setLoaded] = useState(false)

  const size = PAPERS.find((p) => p.id === paper) ?? PAPERS[0]
  const W = size.w
  const H = size.h * (1 + extraPages)
  const textSize = 12 + width * 4

  // Load the saved sketch once.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as Saved
        if (PAPERS.some((p) => p.id === saved.paper)) setPaper(saved.paper)
        setExtraPages(saved.extraPages ?? 0)
        setShapes(Array.isArray(saved.shapes) ? saved.shapes : [])
      }
    } catch {}
    setLoaded(true)
  }, [])

  // Put the cursor in a new text box.
  useEffect(() => {
    if (!textAt) return
    const id = requestAnimationFrame(() => textRef.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [textAt])

  // Save after every change.
  useEffect(() => {
    if (!loaded) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ paper, extraPages, shapes } satisfies Saved))
    } catch {}
  }, [loaded, paper, extraPages, shapes])

  // Redraw everything (sharp on high-DPI screens).
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, W, H)
    // Faint marks where each screen-height ends, so you can see what's "above the fold".
    ctx.save()
    ctx.strokeStyle = "rgba(37, 99, 235, 0.25)"
    ctx.setLineDash([6, 6])
    ctx.lineWidth = 1
    for (let i = 1; i <= extraPages; i++) {
      ctx.beginPath()
      ctx.moveTo(0, size.h * i)
      ctx.lineTo(W, size.h * i)
      ctx.stroke()
    }
    ctx.restore()
    for (const s of shapes) drawShape(ctx, s)
    if (draft) drawShape(ctx, draft)
  }, [W, H, size.h, extraPages, shapes, draft])

  const toPaper = (e: { clientX: number; clientY: number }): Pt => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }

  const change = useCallback(
    (next: Shape[]) => {
      setPast((p) => [...p.slice(-199), shapes])
      setFuture([])
      setShapes(next)
    },
    [shapes],
  )
  const commit = useCallback((s: Shape) => change([...shapes, s]), [change, shapes])

  const commitText = useCallback(() => {
    if (textAt && textValue.trim()) commit({ kind: "text", color, size: textSize, at: textAt, text: textValue })
    setTextAt(null)
    setTextValue("")
  }, [textAt, textValue, color, textSize, commit])

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return
    const p = toPaper(e)
    if (tool === "text") {
      // Stop the browser moving focus away from the text box that is about to appear.
      e.preventDefault()
      commitText()
      setTextAt(p)
      return
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
    // The shape being drawn lives in a ref so fast pointer events never see a stale copy;
    // state only triggers the redraw.
    drafting.current =
      tool === "pen" || tool === "eraser"
        ? { kind: tool, color, width, points: [p] }
        : { kind: tool, color, width, from: p, to: p }
    setDraft(drafting.current)
  }

  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = drafting.current
    if (!d) return
    if (d.kind === "pen" || d.kind === "eraser") {
      // Use every sample the browser recorded, for smooth lines on fast strokes.
      const coalesced = e.nativeEvent.getCoalescedEvents?.() ?? []
      const pts = (coalesced.length ? coalesced : [e.nativeEvent]).map(toPaper)
      drafting.current = { ...d, points: [...d.points, ...pts] }
    } else if (d.kind === "line" || d.kind === "rect") {
      drafting.current = { ...d, to: toPaper(e) }
    }
    setDraft(drafting.current)
  }

  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = drafting.current
    if (!d) return
    if (d.kind === "line" || d.kind === "rect") drafting.current = { ...d, to: toPaper(e) }
    commit(drafting.current!)
    drafting.current = null
    setDraft(null)
  }

  const undo = useCallback(() => {
    if (!past.length) return
    setFuture((f) => [...f, shapes])
    setShapes(past[past.length - 1])
    setPast(past.slice(0, -1))
  }, [past, shapes])
  const redoLast = useCallback(() => {
    if (!future.length) return
    setPast((p) => [...p, shapes])
    setShapes(future[future.length - 1])
    setFuture(future.slice(0, -1))
  }, [future, shapes])

  const clearAll = () => {
    if (!shapes.length) return
    if (!window.confirm("Xoá toàn bộ bản vẽ? Bấm Hoàn tác ngay sau đó nếu muốn lấy lại.")) return
    change([])
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const a = document.createElement("a")
    const d = new Date()
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    a.download = `ftc-phac-thao-${day}.png`
    a.href = canvas.toDataURL("image/png")
    a.click()
  }

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y, and B L R T E for the tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (textAt || (e.target instanceof Element && e.target.closest("input, select, textarea"))) return
      const k = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && k === "z") {
        e.preventDefault()
        if (e.shiftKey) redoLast()
        else undo()
      } else if ((e.ctrlKey || e.metaKey) && k === "y") {
        e.preventDefault()
        redoLast()
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const t = TOOLS.find((x) => x.key === k)
        if (t) setTool(t.id)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [undo, redoLast, textAt])

  // Base shape, plus exactly one color set (never both, so no class-order clashes).
  const BASE =
    "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-bold xl:px-4 xl:text-base transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
  const IDLE = "border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100"
  const ACTIVE = "border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800"
  const BTN = `${BASE} ${IDLE}`

  const rect = canvasRef.current?.getBoundingClientRect()
  const scale = rect ? rect.width / W : 1

  return (
    <div className="flex min-h-full flex-col bg-neutral-100 text-neutral-900 [color-scheme:light]">
      <div
        role="toolbar"
        aria-label="Công cụ vẽ"
        className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-neutral-300 bg-white px-3 py-2 md:px-4 md:py-3"
      >
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tool === t.id}
            aria-label={t.label}
            title={`${t.label} (phím ${t.key.toUpperCase()})`}
            onClick={() => setTool(t.id)}
            className={`${BASE} ${tool === t.id ? ACTIVE : IDLE}`}
          >
            <span aria-hidden className={t.id === "text" ? "font-serif" : ""}>
              {t.icon}
            </span>
            <span className="hidden xl:inline">{t.label}</span>
          </button>
        ))}

        <span className="mx-1 h-8 w-px bg-neutral-300" aria-hidden />

        <label className="inline-flex h-11 items-center gap-2 rounded-lg border border-neutral-300 px-2" title="Màu">
          <span className="sr-only">Màu</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-12 cursor-pointer border-0 bg-transparent p-0" />
        </label>

        <label className="sr-only" htmlFor="sketch-width">
          Nét
        </label>
        <select id="sketch-width" value={width} onChange={(e) => setWidth(Number(e.target.value))} className={BTN}>
          {WIDTHS.map((w) => (
            <option key={w.value} value={w.value}>
              Nét {w.label.toLowerCase()}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="sketch-paper">
          Khổ giấy
        </label>
        <select id="sketch-paper" value={paper} onChange={(e) => setPaper(e.target.value as PaperId)} className={BTN}>
          {PAPERS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        <button type="button" className={BTN} onClick={() => setExtraPages((n) => n + 1)} title="Thêm một màn hình vào cuối trang">
          <span aria-hidden>+</span>
          <span className="hidden lg:inline">Kéo dài</span>
          <span className="sr-only lg:hidden">Kéo dài trang</span>
        </button>
        <button type="button" className={BTN} onClick={() => setExtraPages((n) => Math.max(0, n - 1))} disabled={!extraPages} title="Bớt một màn hình">
          <span aria-hidden>−</span>
          <span className="hidden lg:inline">Thu ngắn</span>
          <span className="sr-only lg:hidden">Thu ngắn trang</span>
        </button>

        <span className="mx-1 h-8 w-px bg-neutral-300" aria-hidden />

        <button type="button" className={BTN} onClick={undo} disabled={!past.length} title="Hoàn tác (Ctrl+Z)">
          <span aria-hidden>↶</span>
          <span className="hidden lg:inline">Hoàn tác</span>
          <span className="sr-only lg:hidden">Hoàn tác</span>
        </button>
        <button type="button" className={BTN} onClick={redoLast} disabled={!future.length} title="Làm lại (Ctrl+Y)">
          <span aria-hidden>↷</span>
          <span className="hidden lg:inline">Làm lại</span>
          <span className="sr-only lg:hidden">Làm lại</span>
        </button>
        <button type="button" className={BTN} onClick={clearAll} disabled={!shapes.length}>
          Xoá hết
        </button>
        <button type="button" className={`${BTN} ml-auto`} onClick={download}>
          <span aria-hidden>⤓</span>
          <span className="hidden sm:inline">Tải ảnh PNG</span>
          <span className="sr-only sm:hidden">Tải ảnh PNG</span>
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-8">
        <div className="relative mx-auto" style={{ width: "100%", maxWidth: W }}>
          <canvas
            ref={canvasRef}
            aria-label={`Giấy vẽ ${size.label}`}
            className="block h-auto w-full touch-none rounded-sm bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12),0_8px_24px_rgba(0,0,0,0.08)]"
            style={{ aspectRatio: `${W} / ${H}`, cursor: tool === "text" ? "text" : "crosshair" }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />
          {textAt && (
            <textarea
              ref={textRef}
              rows={1}
              value={textValue}
              placeholder="Gõ chữ, Enter để xong"
              onChange={(e) => setTextValue(e.target.value)}
              onBlur={commitText}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  commitText()
                } else if (e.key === "Escape") {
                  setTextAt(null)
                  setTextValue("")
                }
              }}
              className="absolute min-w-48 resize-none border border-dashed border-blue-500 bg-white/90 p-0 leading-tight outline-none"
              style={{
                left: textAt.x * scale,
                top: textAt.y * scale,
                fontSize: textSize * scale,
                color,
                fontFamily: FONT,
              }}
            />
          )}
        </div>
        <p className="mx-auto mt-3 max-w-[1440px] text-center text-sm text-neutral-600">
          Bản vẽ được lưu tự động trên trình duyệt này. Phím tắt: B bút, L đường thẳng, R khung, T chữ, E tẩy, Ctrl+Z hoàn tác.
        </p>
      </div>
    </div>
  )
}
