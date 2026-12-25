import type { Idea } from "@/lib/programs"

export function IdeaDetails({ idea }: { idea: Idea }) {
  const rows = [
    ["Người dùng", idea.target_users],
    ["Vấn đề", idea.problem],
    ["Giải pháp", idea.solution],
    ["Phép thử nhỏ nhất", idea.smallest_test],
    ["Nhóm và nguồn lực", idea.team],
  ]
  return (
    <dl className="space-y-4">
      {rows.map(([label, value]) =>
        value ? (
          <div key={label}>
            <dt className="font-mono text-xs font-bold text-ftc-primary">{label}</dt>
            <dd className="mt-1 max-w-prose whitespace-pre-line break-words text-base text-ftc-ink">{value}</dd>
          </div>
        ) : null,
      )}
    </dl>
  )
}
