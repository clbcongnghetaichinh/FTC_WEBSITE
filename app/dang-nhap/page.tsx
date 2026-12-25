import { redirect } from "next/navigation"
import { AlertCircle } from "lucide-react"
import { Breadcrumb } from "@/components/site/ui"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { LoginForm } from "@/components/auth/login-form"
import { SetupNotice } from "@/components/auth/setup-notice"
import { getCurrentMember } from "@/lib/members"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { safeNextPath } from "@/lib/safe-redirect"

export const dynamic = "force-dynamic"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const params = await searchParams
  const next = safeNextPath(params.next)
  if (await getCurrentMember()) redirect(next)

  return (
    <div className="ftc-site ftc-grid flex min-h-screen flex-col bg-ftc-ice text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-md flex-1 px-4 py-12 focus:outline-none lg:py-20">
        <Breadcrumb current="Đăng nhập" />
        <p className="font-mono text-xs font-bold uppercase tracking-[0.05em] text-ftc-primary">&gt; dang-nhap</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight text-ftc-ink">Đăng nhập FTC</h1>
        <p className="mt-2 mb-6 text-base text-ftc-muted">Dành cho thành viên câu lạc bộ để xem tài liệu và thông báo nội bộ.</p>
        {params.error && (
          <p role="alert" className="mb-4 flex items-start gap-2 rounded-ftc-sm bg-ftc-error-bg px-4 py-3 text-base text-ftc-error">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            Liên kết xác nhận không hợp lệ hoặc đã hết hạn. Hãy đăng nhập lại để nhận liên kết mới.
          </p>
        )}
        {isSupabaseConfigured ? <LoginForm next={next} /> : <SetupNotice />}
      </main>
      <SiteFooter />
    </div>
  )
}
