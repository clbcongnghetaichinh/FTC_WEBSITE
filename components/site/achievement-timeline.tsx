"use client"

import Image from "next/image"
import { useState } from "react"
import { SearchX } from "lucide-react"
import { FilterChips } from "@/components/site/filter-chips"
import { EmptyState, Eyebrow, OutlineButton, toTag } from "@/components/site/ui"
import { ACHIEVEMENT_CATEGORIES, type Achievement, type AchievementCategory } from "@/lib/achievements"

type Filter = "Tất cả" | AchievementCategory

export function AchievementTimeline({ achievements }: { achievements: Achievement[] }) {
  const [filter, setFilter] = useState<Filter>("Tất cả")
  const filters: Filter[] = ["Tất cả", ...ACHIEVEMENT_CATEGORIES]
  const shown = filter === "Tất cả" ? achievements : achievements.filter((a) => a.category === filter)

  const years = [...new Set(shown.map((a) => a.year))].sort((a, b) => b - a)

  return (
    <>
      <div className="mb-10">
        <FilterChips options={filters} value={filter} onChange={setFilter} label="Lọc theo loại thành tích" getLabel={toTag} />
      </div>

      {years.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-8 w-8" />}
          message="Chưa có thành tích nào trong mục này."
          action={<OutlineButton onClick={() => setFilter("Tất cả")}>Xem tất cả thành tích</OutlineButton>}
        />
      ) : (
        <>
        <MilestoneChart items={shown} />
        <ol className="space-y-10">
          {years.map((year) => (
            <li key={year} className="grid gap-4 md:grid-cols-[120px_1fr] md:gap-8">
              <h3 className="text-3xl font-bold tabular-nums text-ftc-primary md:pt-1">{year}</h3>
              <ul className="space-y-4 border-l-2 border-ftc-line pl-6">
                {shown
                  .filter((a) => a.year === year)
                  .map((a) => (
                    <li key={a.id} id={`m-${a.id}`} className="relative scroll-mt-32">
                      <span
                        className="absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-ftc-mist bg-ftc-accent shadow-[0_0_0_4px_rgb(34_211_238/0.15)]"
                        aria-hidden
                      />
                      <article className="grid overflow-hidden rounded-ftc-card border border-ftc-line bg-ftc-surface sm:grid-cols-[minmax(0,1fr)_240px]">
                        <div className="p-6">
                          <Eyebrow>
                            {a.category}
                            {a.date && <span className="ml-2 normal-case tracking-normal text-ftc-muted">· {a.date}</span>}
                          </Eyebrow>
                          <h4 className="mt-1 text-xl font-bold text-ftc-ink">{a.title}</h4>
                          <p className="mt-2 max-w-prose text-base text-ftc-muted">{a.description}</p>
                        </div>
                        {a.image && (
                          <div className="relative aspect-video sm:aspect-auto">
                            <Image src={a.image} alt={a.title} fill className="object-cover" sizes="240px" />
                          </div>
                        )}
                      </article>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ol>
        </>
      )}
    </>
  )
}

/** Milestones as points on a rising line along a year axis. Each point links to its card below. */
function MilestoneChart({ items }: { items: Achievement[] }) {
  const sorted = [...items].sort((a, b) => a.year - b.year)
  const min = sorted[0].year
  const max = sorted[sorted.length - 1].year
  const span = Math.max(1, max - min)
  // x by year, y rising with each milestone (top = latest)
  const pts = sorted.map((a, i) => ({
    a,
    x: 6 + ((a.year - min) / span) * 88,
    y: sorted.length === 1 ? 50 : 82 - (i / (sorted.length - 1)) * 64,
  }))
  const years = Array.from({ length: span + 1 }, (_, i) => min + i)
  return (
    <figure className="mb-12 rounded-ftc-card border border-ftc-line bg-ftc-surface/80 p-4 md:p-6">
      <figcaption className="mb-2 font-mono text-xs font-bold text-ftc-primary">milestones.chart</figcaption>
      <div className="relative h-56">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {[25, 50, 75].map((g) => (
            <line key={g} x1="0" x2="100" y1={g} y2={g} stroke="rgb(255 255 255 / 0.06)" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
          ))}
          <polyline
            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
            className="ftc-draw"
            fill="none"
            stroke="var(--color-ftc-accent)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {pts.map(({ a, x, y }) => (
          <a
            key={a.id}
            href={`#m-${a.id}`}
            className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
            style={{ left: `${x}%`, top: `${y}%` }}
            aria-label={`${a.date ?? a.year}: ${a.title}`}
          >
            <span className="h-3.5 w-3.5 rounded-full bg-ftc-accent shadow-[0_0_0_6px_rgb(34_211_238/0.18)] transition-transform duration-150 ease-out group-hover:scale-125" />
            <span className="pointer-events-none absolute bottom-full mb-1 hidden w-max max-w-[220px] rounded-ftc-sm border border-ftc-line bg-ftc-surface-2 px-3 py-2 text-sm font-bold text-ftc-ink shadow-ftc-medium group-hover:block group-focus-visible:block">
              {a.title}
            </span>
          </a>
        ))}
      </div>
      <div className="relative mt-2 h-6 border-t border-ftc-line font-mono text-xs text-ftc-muted">
        {years.map((yr) => (
          <span key={yr} className="absolute top-1 -translate-x-1/2 tabular-nums" style={{ left: `${6 + ((yr - min) / span) * 88}%` }}>
            {yr}
          </span>
        ))}
      </div>
    </figure>
  )
}
