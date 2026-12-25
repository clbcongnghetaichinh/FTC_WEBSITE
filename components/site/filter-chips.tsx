"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

/** Row of toggle buttons where exactly one option is selected (shown by fill and a check mark). */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
  getLabel = (o) => o,
}: {
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  label: string
  getLabel?: (option: T) => string
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((o) => {
        const selected = o === value
        return (
          <button
            key={o}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(o)}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 font-mono text-sm font-bold transition-colors duration-150 ease-out",
              selected
                ? "border-ftc-accent bg-ftc-accent/15 text-ftc-primary"
                : "border-ftc-border text-ftc-muted hover:border-ftc-primary hover:text-ftc-ink",
            )}
          >
            {selected && <Check className="h-4 w-4" aria-hidden />}
            {getLabel(o)}
          </button>
        )
      })}
    </div>
  )
}
