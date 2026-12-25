import { setRole } from "@/app/quan-tri/actions"
import { ActionForm } from "@/components/admin/action-form"
import { AdminHeading, Badge, LoadError } from "@/components/admin/admin-ui"
import { INPUT } from "@/components/site/input-class"
import { requireRole, type Profile } from "@/lib/members"
import { ADMIN_ROLES, MEMBER_ROLES, ROLE_LABELS } from "@/lib/roles"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

export default async function AccountsAdminPage() {
  const me = await requireRole(ADMIN_ROLES, "/quan-tri/tai-khoan")
  const supabase = await createClient()
  const { data, error } = await supabase.from("profiles").select("id, display_name, student_id, role").order("display_name").returns<Profile[]>()
  // People waiting for approval come first.
  const accounts = [...(data ?? [])].sort((a, b) => Number(b.role === "guest") - Number(a.role === "guest"))

  return (
    <>
      <AdminHeading title="Tài khoản" description="Xác nhận thành viên mới và giao vai trò. Bạn không thể đổi vai trò của chính mình." />
      {error ? (
        <LoadError />
      ) : (
        <ul className="divide-y divide-ftc-line rounded-ftc-card border border-ftc-line bg-ftc-surface">
          {accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
              <span>
                <span className="block text-base font-bold text-ftc-ink">{a.display_name}</span>
                <span className="block font-mono text-sm text-ftc-muted">{a.student_id ?? "Chưa có MSSV"}</span>
              </span>
              {a.id === me.user.id ? (
                <Badge tone="good">{ROLE_LABELS[a.role]} (bạn)</Badge>
              ) : (
                <ActionForm action={setRole.bind(null, a.id)} submit="Lưu vai trò" tone="outline" className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                  <select name="role" defaultValue={a.role} aria-label={`Vai trò của ${a.display_name}`} className={cn(INPUT, "mt-0 sm:w-56")}>
                    {MEMBER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
