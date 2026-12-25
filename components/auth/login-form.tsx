"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { INPUT } from "@/components/site/input-class"
import { FilterChips } from "@/components/site/filter-chips"

type Mode = "login" | "signup"

export function LoginForm({ next }: { next: string }) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>("login")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setNotice("")
    const form = new FormData(e.currentTarget)
    const email = String(form.get("email") ?? "").trim()
    const password = String(form.get("password") ?? "")
    const supabase = createClient()
    setBusy(true)
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.replace(next)
        router.refresh()
      } else {
        const fullName = String(form.get("fullName") ?? "").trim()
        const studentId = String(form.get("studentId") ?? "").trim().toUpperCase()
        if (studentId && !/^K\d{9}$/.test(studentId)) throw new Error("MSSV chưa đúng dạng. Hãy nhập chữ K và 9 chữ số, ví dụ K224141234.")
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, student_id: studentId },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          },
        })
        if (error) throw error
        setNotice("Đã tạo tài khoản. Hãy mở email để xác nhận, sau đó đăng nhập.")
        setMode("login")
      }
    } catch (err) {
      setError(err instanceof Error ? translate(err.message) : "Có lỗi xảy ra, vui lòng thử lại.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-ftc-card border border-ftc-line bg-ftc-surface p-6 shadow-ftc-raised md:p-8">
      <FilterChips
        options={["login", "signup"] as const}
        value={mode}
        onChange={(m) => {
          setMode(m)
          setError("")
        }}
        label="Đăng nhập hoặc đăng ký"
        getLabel={(m) => (m === "login" ? "Đăng nhập" : "Đăng ký")}
      />

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {mode === "signup" && (
          <>
            <label className="block text-base font-bold text-ftc-ink">
              Họ và tên
              <input name="fullName" required autoComplete="name" className={INPUT} />
            </label>
            <label className="block text-base font-bold text-ftc-ink">
              MSSV
              <input name="studentId" placeholder="K#########" className={INPUT} />
            </label>
          </>
        )}
        <label className="block text-base font-bold text-ftc-ink">
          Email
          <input name="email" type="email" required autoComplete="email" className={INPUT} />
        </label>
        <label className="block text-base font-bold text-ftc-ink">
          Mật khẩu
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className={INPUT}
          />
        </label>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-ftc-sm bg-ftc-error-bg px-4 py-3 text-base text-ftc-error">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="flex items-start gap-2 rounded-ftc-sm bg-ftc-success-bg px-4 py-3 text-base text-ftc-success">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="flex min-h-11 w-full items-center justify-center rounded-ftc-sm bg-ftc-accent px-5 text-base font-bold text-ftc-navy transition-colors duration-150 ease-out hover:bg-ftc-accent-hover disabled:opacity-60"
        >
          {busy ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
        </button>
      </form>

      {mode === "signup" && (
        <p className="mt-4 text-sm text-ftc-muted">
          Tài khoản mới cần được ban điều hành xác nhận là thành viên FTC trước khi xem được nội dung dành cho thành viên.
        </p>
      )}
    </div>
  )
}

function translate(message: string) {
  if (/invalid login credentials/i.test(message)) return "Email hoặc mật khẩu không đúng. Hãy kiểm tra lại rồi thử lần nữa."
  if (/email not confirmed/i.test(message)) return "Email chưa được xác nhận. Hãy mở hộp thư và bấm vào liên kết xác nhận."
  if (/already registered/i.test(message)) return "Email này đã có tài khoản. Hãy chọn Đăng nhập."
  // The database is paused or unreachable. Each browser words this differently.
  if (/failed to fetch|fetch failed|networkerror|load failed/i.test(message)) return "Chưa kết nối được máy chủ đăng nhập. Hãy thử lại sau ít phút."
  return message
}
