import type { Metadata } from "next"
import type { ReactNode } from "react"
import { AdminNav } from "@/components/admin/admin-nav"
import { SetupNotice } from "@/components/auth/setup-notice"
import { SiteHeader } from "@/components/site/site-header"
import { Container } from "@/components/site/ui"
import { ADMIN_RESOURCES } from "@/lib/admin/resources"
import { requireRole } from "@/lib/members"
import { ADMIN_ROLES, LAB_ROLES, PARTNER_ROLES, ROLE_LABELS, STAFF_ROLES } from "@/lib/roles"
import { isSupabaseConfigured } from "@/lib/supabase/config"

export const metadata: Metadata = { title: "Quản trị | FTC", robots: { index: false, follow: false } }
export const dynamic = "force-dynamic"

export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured) {
    return (
      <Shell>
        <SetupNotice />
      </Shell>
    )
  }
  // Pages and actions check the role again for their own area.
  const { role, profile } = await requireRole(STAFF_ROLES)
  const items = [
    { href: "/quan-tri", label: "Tổng quan", roles: STAFF_ROLES },
    { href: "/quan-tri/y-tuong", label: "Ý tưởng", roles: LAB_ROLES },
    { href: "/quan-tri/de-xuat", label: "Đề xuất hợp tác", roles: PARTNER_ROLES },
    ...ADMIN_RESOURCES.map((r) => ({ href: `/quan-tri/${r.key}`, label: r.title, roles: r.roles })),
    { href: "/quan-tri/tai-khoan", label: "Tài khoản", roles: ADMIN_ROLES },
    { href: "/quan-tri/cai-dat", label: "Cài đặt", roles: ADMIN_ROLES },
  ].filter((i) => i.roles.includes(role))

  return (
    <Shell>
      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div>
          <p className="mb-4 px-4 text-sm text-ftc-muted">
            <span className="block font-bold text-ftc-ink">{profile?.display_name}</span>
            {ROLE_LABELS[role]}
          </p>
          <AdminNav items={items.map(({ href, label }) => ({ href, label }))} />
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="py-8 focus:outline-none lg:py-12">
        <Container>{children}</Container>
      </main>
    </div>
  )
}
