import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function AdminHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-3xl font-bold leading-tight text-ftc-ink">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-base text-ftc-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-4 inline-flex min-h-11 items-center text-base text-ftc-primary underline-offset-4 hover:underline">
      ← {children}
    </Link>
  )
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "good" | "wait"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-bold",
        tone === "neutral" && "border-ftc-border text-ftc-muted",
        tone === "good" && "border-ftc-success/50 bg-ftc-success-bg text-ftc-success",
        tone === "wait" && "border-ftc-warning/50 bg-ftc-warning-bg text-ftc-warning",
      )}
    >
      {children}
    </span>
  )
}

/** Shown when a list could not be read, so an error never looks like an empty list. */
export function LoadError() {
  return (
    <p role="alert" className="rounded-ftc-card border border-ftc-error/50 bg-ftc-error-bg p-6 text-base text-ftc-error">
      Chưa tải được dữ liệu. Hãy kiểm tra đã chạy file supabase/migrations/0002_programs_and_admin.sql, rồi tải lại trang.
    </p>
  )
}
