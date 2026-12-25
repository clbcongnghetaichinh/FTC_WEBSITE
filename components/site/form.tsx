"use client"

import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { FormState } from "@/lib/form-state"

/** A label with its control. Optional fields say so, so visitors know what they can skip. */
export function Field({ label, hint, optional, children }: { label: string; hint?: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="block text-base font-bold text-ftc-ink">
      {label}
      {optional && <span className="ml-2 text-sm font-normal text-ftc-muted">(không bắt buộc)</span>}
      {children}
      {hint && <span className="mt-1 block text-sm font-normal text-ftc-muted">{hint}</span>}
    </label>
  )
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state) return null
  const Icon = state.ok ? CheckCircle2 : AlertCircle
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "flex items-start gap-2 rounded-ftc-sm px-4 py-3 text-base",
        state.ok ? "bg-ftc-success-bg text-ftc-success" : "bg-ftc-error-bg text-ftc-error",
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      {state.message}
    </p>
  )
}

export function SubmitButton({ children, tone = "solid", confirm }: { children: ReactNode; tone?: "solid" | "outline" | "danger"; confirm?: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault()
      }}
      className={cn(
        "inline-flex min-h-11 w-full items-center justify-center rounded-ftc-sm px-5 text-base font-bold transition-colors duration-150 ease-out disabled:opacity-60 sm:w-auto",
        tone === "solid" && "bg-ftc-accent text-ftc-navy hover:bg-ftc-accent-hover",
        tone === "outline" && "border border-ftc-border text-ftc-ink hover:border-ftc-primary hover:text-ftc-primary",
        tone === "danger" && "border border-ftc-error/60 text-ftc-error hover:bg-ftc-error-bg",
      )}
    >
      {pending ? "Đang xử lý…" : children}
    </button>
  )
}
