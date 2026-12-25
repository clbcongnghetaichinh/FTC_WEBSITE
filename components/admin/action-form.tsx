"use client"

import { useActionState, useEffect, useRef, type ReactNode } from "react"
import { FormMessage, SubmitButton } from "@/components/site/form"
import type { FormState } from "@/lib/form-state"

type Action = (state: FormState, form: FormData) => Promise<FormState>

/** A form tied to a server action, with its message and button. Keeps what was typed when saving fails. */
export function ActionForm({
  action,
  submit,
  tone,
  confirm,
  className,
  resetOnDone = false,
  children,
}: {
  action: Action
  submit: string
  tone?: "solid" | "outline" | "danger"
  confirm?: string
  className?: string
  resetOnDone?: boolean
  children?: ReactNode
}) {
  const [state, run] = useActionState(action, null)
  const ref = useRef<HTMLFormElement>(null)
  // React clears a form after its action runs. Stop that, so an error never wipes the answers.
  useEffect(() => {
    const form = ref.current
    if (!form) return
    const keep = (e: Event) => {
      if (e.target === form) e.preventDefault()
    }
    form.addEventListener("reset", keep)
    return () => form.removeEventListener("reset", keep)
  }, [])
  useEffect(() => {
    if (!resetOnDone || !state?.ok) return
    ref.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[type=text], input:not([type]), input[type=email], input[type=tel], textarea").forEach((el) => {
      el.value = ""
    })
  }, [state, resetOnDone])

  return (
    <form ref={ref} action={run} className={className ?? "space-y-6"}>
      {children}
      <FormMessage state={state} />
      <SubmitButton tone={tone} confirm={confirm}>
        {submit}
      </SubmitButton>
    </form>
  )
}
