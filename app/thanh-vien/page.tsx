import { redirect } from "next/navigation"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { Inbox } from "lucide-react"
import { EmptyState, OutlineLink, PageHero, Section, SectionHeading } from "@/components/site/ui"
import { SetupNotice } from "@/components/auth/setup-notice"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { MemberWork } from "@/components/site/member-work"
import { getCurrentMember } from "@/lib/members"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

type MemberPost = {
  id: string
  kind: "announcement" | "document" | "schedule" | "template"
  title: string
  body: string | null
  link_url: string | null
  published_at: string
}

const SECTIONS: { kind: MemberPost["kind"]; title: string; empty: string }[] = [
  { kind: "announcement", title: "Thông báo nội bộ", empty: "Chưa có thông báo. Thông báo mới của ban điều hành sẽ hiện ở đây." },
  { kind: "schedule", title: "Lịch sinh hoạt", empty: "Chưa có lịch sinh hoạt. Lịch mới sẽ hiện ở đây khi được đăng." },
  { kind: "document", title: "Tài liệu thành viên", empty: "Chưa có tài liệu. Tài liệu được chia sẻ sẽ hiện ở đây." },
  { kind: "template", title: "Biểu mẫu", empty: "Chưa có biểu mẫu. Biểu mẫu dùng chung của câu lạc bộ sẽ hiện ở đây." },
]

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">{children}</main>
      <SiteFooter />
    </div>
  )
}

export default async function MemberAreaPage() {
  if (!isSupabaseConfigured) {
    return (
      <Shell>
        <PageHero crumb="Thành viên" eyebrow="thanh-vien" title="Khu vực thành viên" description="Nội dung dành riêng cho thành viên FTC." />
        <Section tone="white">
          <SetupNotice />
        </Section>
      </Shell>
    )
  }

  const member = await getCurrentMember()
  if (!member) redirect("/dang-nhap?next=/thanh-vien")

  const name = member.profile?.display_name ?? member.user.email ?? "bạn"

  if (!member.isMember) {
    return (
      <Shell>
        <PageHero crumb="Thành viên" eyebrow="thanh-vien" title={`Xin chào, ${name}`} description="Tài khoản của bạn đang chờ xác nhận." />
        <Section tone="white">
          <p className="max-w-prose text-base text-ftc-muted">
            Ban điều hành FTC sẽ kiểm tra và xác nhận tài khoản là thành viên câu lạc bộ. Sau khi được xác nhận, bạn sẽ xem
            được thông báo, lịch sinh hoạt và tài liệu nội bộ tại đây.
          </p>
          <div className="mt-6">
            <SignOutButton />
          </div>
        </Section>
      </Shell>
    )
  }

  const supabase = await createClient()
  const { data } = await supabase
    .from("member_posts")
    .select("id, kind, title, body, link_url, published_at")
    .order("published_at", { ascending: false })
  const posts = (data ?? []) as MemberPost[]
  const work = await MemberWork({ userId: member.user.id })

  return (
    <Shell>
      <PageHero crumb="Thành viên" eyebrow="thanh-vien" title={`Xin chào, ${name}`} description="Nội dung dành riêng cho thành viên FTC." />
      {member.isStaff && (
        <Section tone="white">
          <OutlineLink href="/quan-tri">Vào khu vực quản trị</OutlineLink>
        </Section>
      )}
      {work}
      {SECTIONS.map((s, i) => {
        const items = posts.filter((p) => p.kind === s.kind)
        return (
          <Section key={s.kind} tone={i % 2 ? "ice" : "white"}>
            <SectionHeading title={s.title} />
            {items.length === 0 ? (
              <EmptyState icon={<Inbox className="h-8 w-8" />} message={s.empty} />
            ) : (
              <ul className="grid gap-6 md:grid-cols-2">
                {items.map((p) => (
                  <li key={p.id} className="rounded-ftc-card border border-ftc-line bg-ftc-surface p-6">
                    <p className="text-xs text-ftc-muted">{new Date(p.published_at).toLocaleDateString("vi-VN")}</p>
                    <h3 className="mt-1 text-xl font-bold text-ftc-ink">{p.title}</h3>
                    {p.body && <p className="mt-2 whitespace-pre-line text-base text-ftc-muted">{p.body}</p>}
                    {p.link_url && (
                      <a
                        href={p.link_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex min-h-11 items-center text-base font-bold text-ftc-primary underline-offset-4 hover:text-ftc-primary-dark hover:underline"
                      >
                        Mở liên kết →
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )
      })}
      <Section tone="white">
        <SignOutButton />
      </Section>
    </Shell>
  )
}
