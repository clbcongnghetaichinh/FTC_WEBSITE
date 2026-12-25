"use client"

import Image from "next/image"
import { useState } from "react"
import { Info, UserRound } from "lucide-react"
import { cn } from "@/lib/utils"
import { FilterChips } from "@/components/site/filter-chips"
import type { Department, Member, Term } from "@/lib/club"

function Avatar({ member, size }: { member?: Member; size: "sm" | "md" }) {
  const box = size === "md" ? "h-14 w-14" : "h-11 w-11"
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-ftc-sm bg-ftc-navy-soft", box)}>
      {member?.photo ? (
        <Image src={member.photo} alt={member.name} fill className="object-cover" sizes="56px" />
      ) : (
        <UserRound className="absolute inset-0 m-auto h-1/2 w-1/2 text-ftc-muted/60" aria-hidden />
      )}
    </div>
  )
}

function MemberRow({ member, fallbackRole }: { member?: Member; fallbackRole: string }) {
  return (
    <li className="flex items-center gap-3">
      <Avatar member={member} size="sm" />
      <div className="min-w-0">
        <p className={cn("truncate text-base font-bold", member ? "text-ftc-ink" : "text-ftc-muted")}>
          {member?.name ?? "Đang cập nhật"}
        </p>
        <p className="text-base text-ftc-muted">{member?.role ?? fallbackRole}</p>
      </div>
    </li>
  )
}

// Where each department sits around the board on desktop, and where its link line ends
// (in % of the grid). Up to 8 departments fit around the centre.
const NODE_CELLS = [
  "lg:col-start-1 lg:row-start-1",
  "lg:col-start-3 lg:row-start-1",
  "lg:col-start-1 lg:row-start-2",
  "lg:col-start-3 lg:row-start-2",
  "lg:col-start-2 lg:row-start-3",
  "lg:col-start-2 lg:row-start-1",
  "lg:col-start-1 lg:row-start-3",
  "lg:col-start-3 lg:row-start-3",
]
const NODE_POINTS: [number, number][] = [
  [17, 17],
  [83, 17],
  [17, 50],
  [83, 50],
  [50, 83],
  [50, 17],
  [17, 83],
  [83, 83],
]

export function MemberTree({ terms, departments }: { terms: Term[]; departments: Department[] }) {
  const [termId, setTermId] = useState(terms[0]?.id)
  const term = terms.find((t) => t.id === termId) ?? terms[0]
  if (!term) return null
  const isEmpty = term.board.length === 0 && Object.values(term.departments).every((m) => !m?.length)

  return (
    <>
      <div className="mb-6">
        <FilterChips
          options={terms.map((t) => t.id)}
          value={term.id}
          onChange={setTermId}
          label="Chọn nhiệm kỳ"
          getLabel={(id) => terms.find((t) => t.id === id)?.label ?? id}
        />
      </div>

      {isEmpty && (
        <p className="mb-6 flex items-start gap-2 rounded-ftc-sm bg-ftc-warning-bg px-4 py-3 text-base text-ftc-warning" role="note">
          <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          Danh sách thành viên của {term.label.toLowerCase()} đang được cập nhật.
        </p>
      )}
      {/* Network: the board is the central node, each department a node linked to it.
          Desktop: 3x3 grid with lines drawn from the centre. Phones: a vertical chain. */}
      <div className="relative">
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {NODE_POINTS.slice(0, departments.length).map(([x, y], i) => (
            <line
              key={i}
              x1="50"
              y1="50"
              x2={x}
              y2={y}
              stroke="var(--color-ftc-accent)"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <span aria-hidden className="absolute bottom-4 left-6 top-4 w-px bg-ftc-accent/40 lg:hidden" />

        <div className="relative grid gap-4 lg:grid-cols-3 lg:grid-rows-3 lg:gap-x-16 lg:gap-y-10">
          {/* Board: central node */}
          <div className="relative pl-12 lg:col-start-2 lg:row-start-2 lg:pl-0">
            <span aria-hidden className="absolute left-[19px] top-8 h-3.5 w-3.5 rounded-full bg-ftc-accent shadow-[0_0_0_6px_rgb(34_211_238/0.18)] lg:hidden" />
            <div className="rounded-ftc-card border border-ftc-accent/60 bg-ftc-surface p-5 text-center shadow-ftc-glow">
              <p className="font-mono text-xs font-bold text-ftc-primary">node_00 · core</p>
              <div className="mt-3 flex justify-center -space-x-2">
                {(term.board.length ? term.board : [undefined]).map((m, i) => (
                  <Avatar key={m?.name ?? i} member={m} size="md" />
                ))}
              </div>
              <p className="mt-3 text-lg font-bold text-ftc-ink">Ban điều hành</p>
              <p className="text-base text-ftc-muted">
                {term.board.length ? term.board.map((m) => `${m.name} (${m.role})`).join(" · ") : `Chủ nhiệm · ${term.label.toLowerCase()}`}
              </p>
            </div>
          </div>

          {departments.map((d, i) => {
            const members = term.departments[d.id] ?? []
            return (
              <div key={d.id} className={cn("relative pl-12 lg:pl-0", NODE_CELLS[i])}>
                <span aria-hidden className="absolute left-[21px] top-7 h-2.5 w-2.5 rounded-full border-2 border-ftc-accent bg-ftc-navy lg:hidden" />
                <div className="h-full rounded-ftc-card border border-ftc-line bg-ftc-surface p-4">
                  <p className="font-mono text-xs font-bold text-ftc-primary">node_{String(i + 1).padStart(2, "0")}</p>
                  <p className="mt-1 font-bold text-ftc-ink">{d.name}</p>
                  <ul className="mt-3 space-y-3">
                    {members.length ? (
                      members.map((m) => <MemberRow key={m.name} member={m} fallbackRole="Thành viên" />)
                    ) : (
                      <MemberRow fallbackRole="Trưởng ban" />
                    )}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
