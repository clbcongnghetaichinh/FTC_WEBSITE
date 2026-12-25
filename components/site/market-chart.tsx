// Decorative candlestick chart for the hero. The series is made up and shows no numbers or
// labels, so it can't be read as real market data. Hidden from screen readers.

type Candle = { open: number; close: number; high: number; low: number }

// Fixed pseudo-random walk so the server and browser draw the same chart.
function series(count: number): Candle[] {
  let seed = 7
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const out: Candle[] = []
  let price = 40
  for (let i = 0; i < count; i++) {
    const drift = 1.1 // gently rising overall
    const open = price
    const close = open + (rand() - 0.42) * 9 + drift
    const high = Math.max(open, close) + rand() * 4
    const low = Math.min(open, close) - rand() * 4
    out.push({ open, close, high, low })
    price = close
  }
  return out
}

const W = 520
const H = 360
const candles = series(26)
const lo = Math.min(...candles.map((c) => c.low))
const hi = Math.max(...candles.map((c) => c.high))
const y = (v: number) => H - 30 - ((v - lo) / (hi - lo)) * (H - 70)
const step = W / candles.length

export function MarketChart({ className }: { className?: string }) {
  const line = candles.map((c, i) => `${(i + 0.5) * step},${y(c.close)}`).join(" ")
  const area = `0,${H} ${line} ${W},${H}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden preserveAspectRatio="none">
      <defs>
        <linearGradient id="ftc-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--color-ftc-accent)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--color-ftc-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* horizontal guide lines */}
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgb(255 255 255 / 0.06)" strokeDasharray="4 6" />
      ))}
      {candles.map((c, i) => {
        const up = c.close >= c.open
        const x = i * step + step * 0.25
        const top = y(Math.max(c.open, c.close))
        const h = Math.max(2, Math.abs(y(c.open) - y(c.close)))
        return (
          <g key={i} className="ftc-rise" style={{ animationDelay: `${0.3 + i * 0.05}s` }} opacity={up ? 0.7 : 0.35}>
            <line
              x1={x + step * 0.25}
              x2={x + step * 0.25}
              y1={y(c.high)}
              y2={y(c.low)}
              stroke={up ? "var(--color-ftc-accent)" : "var(--color-ftc-muted)"}
              strokeWidth="1"
            />
            <rect
              x={x}
              y={top}
              width={step * 0.5}
              height={h}
              rx="1.5"
              fill={up ? "var(--color-ftc-accent)" : "transparent"}
              stroke={up ? "none" : "var(--color-ftc-muted)"}
            />
          </g>
        )
      })}
      <polygon points={area} fill="url(#ftc-area)" />
      <polyline
        points={line}
        className="ftc-draw"
        fill="none"
        stroke="var(--color-ftc-primary)"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
