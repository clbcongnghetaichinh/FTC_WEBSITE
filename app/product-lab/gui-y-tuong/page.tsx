import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Lock } from "lucide-react"
import { submitIdea } from "@/app/product-lab/actions"
import { ActionForm } from "@/components/admin/action-form"
import { SetupNotice } from "@/components/auth/setup-notice"
import { Field } from "@/components/site/form"
import { INPUT } from "@/components/site/input-class"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { EmptyState, OutlineLink, PageHero, Section } from "@/components/site/ui"
import { getCurrentMember } from "@/lib/members"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Gửi ý tưởng | FTC Product Lab", robots: { index: false } }
export const dynamic = "force-dynamic"

export default async function SubmitIdeaPage() {
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <PageHero
          crumb="Gửi ý tưởng"
          parent={{ name: "Product Lab", href: "/product-lab" }}
          eyebrow="gui-y-tuong"
          title="Gửi ý tưởng"
          description="Chưa cần hoàn chỉnh. Viết ngắn, rõ, và nêu cách thử nhỏ nhất để biết ý tưởng có đúng không."
        />
        <Section tone="white">
          <div className="max-w-2xl">{await content()}</div>
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}

async function content() {
  if (!isSupabaseConfigured) return <SetupNotice />
  const member = await getCurrentMember()
  if (!member) redirect("/dang-nhap?next=/product-lab/gui-y-tuong")

  const closed = (message: string) => (
    <EmptyState icon={<Lock className="h-8 w-8" />} message={message} action={<OutlineLink href="/product-lab">Về Product Lab</OutlineLink>} />
  )
  if (!member.isMember) return closed("Tài khoản của bạn đang chờ ban điều hành xác nhận. Sau đó bạn có thể gửi ý tưởng tại đây.")
  const supabase = await createClient()
  const { data: settings } = await supabase.from("site_settings").select("ideas_open").maybeSingle()
  if (!settings?.ideas_open) return closed("Hiện chưa mở nhận ý tưởng.")

  return (
    <ActionForm action={submitIdea} submit="Gửi ý tưởng" resetOnDone>
      <Field label="Tên ý tưởng">
        <input type="text" name="title" required minLength={5} maxLength={120} className={INPUT} />
      </Field>
      <Field label="Người dùng" hint="Ai gặp vấn đề này? Càng cụ thể càng tốt.">
        <textarea name="target_users" required rows={2} minLength={5} maxLength={500} className={INPUT} />
      </Field>
      <Field label="Vấn đề" hint="Họ đang gặp khó khăn gì, và vì sao bạn biết?">
        <textarea name="problem" required rows={4} minLength={10} maxLength={2000} className={INPUT} />
      </Field>
      <Field label="Giải pháp">
        <textarea name="solution" required rows={4} minLength={10} maxLength={2000} className={INPUT} />
      </Field>
      <Field label="Phép thử nhỏ nhất" hint="Việc nhỏ nhất bạn có thể làm để kiểm tra ý tưởng, ví dụ phỏng vấn năm người.">
        <textarea name="smallest_test" required rows={3} minLength={5} maxLength={1000} className={INPUT} />
      </Field>
      <Field label="Nhóm và nguồn lực" optional hint="Ai cùng làm, bạn cần thêm người hoặc công cụ gì?">
        <textarea name="team" rows={3} maxLength={1000} className={INPUT} />
      </Field>
    </ActionForm>
  )
}
