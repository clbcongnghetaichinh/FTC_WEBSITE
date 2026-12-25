import Link from "next/link"
import { AdminHeading } from "@/components/admin/admin-ui"
import { GLASS, GLASS_HOVER } from "@/components/site/ui"
import { requireRole } from "@/lib/members"
import { ADMIN_ROLES, LAB_ROLES, PARTNER_ROLES, STAFF_ROLES } from "@/lib/roles"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

export default async function AdminHome() {
  if (!isSupabaseConfigured) return null
  const { role } = await requireRole(STAFF_ROLES)
  const supabase = await createClient()
  const count = (table: string) => supabase.from(table).select("*", { count: "exact", head: true })

  const cards = await Promise.all(
    [
      { roles: LAB_ROLES, href: "/quan-tri/y-tuong", label: "ý tưởng chờ xem xét", query: () => count("ideas").in("status", ["submitted", "reviewing"]) },
      { roles: LAB_ROLES, href: "/quan-tri/san-pham", label: "sản phẩm đang làm", query: () => count("products").neq("stage", "archived") },
      { roles: PARTNER_ROLES, href: "/quan-tri/de-xuat", label: "đề xuất hợp tác mới", query: () => count("partner_proposals").eq("status", "new") },
      { roles: PARTNER_ROLES, href: "/quan-tri/viec-lam", label: "vị trí đang hiển thị", query: () => count("job_openings").eq("published", true) },
      { roles: ADMIN_ROLES, href: "/quan-tri/tai-khoan", label: "tài khoản chờ xác nhận", query: () => count("profiles").eq("role", "guest") },
    ]
      .filter((c) => c.roles.includes(role))
      .map(async ({ query, href, label }) => {
        const { count, error } = await query()
        return { href, label, value: error ? "–" : (count ?? 0) }
      }),
  )

  return (
    <>
      <AdminHeading title="Tổng quan" description="Những việc đang chờ bạn xử lý." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className={cn(GLASS, GLASS_HOVER, "block p-6")}>
              <span className="block font-mono text-3xl font-bold tabular-nums text-ftc-primary">{c.value}</span>
              <span className="mt-1 block text-base text-ftc-muted">{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
