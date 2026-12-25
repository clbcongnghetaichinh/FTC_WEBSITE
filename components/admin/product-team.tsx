import { removeTeamMember, saveTeamMember } from "@/app/quan-tri/actions"
import { ActionForm } from "@/components/admin/action-form"
import { Field } from "@/components/site/form"
import { INPUT } from "@/components/site/input-class"
import { TEAM_ROLES, type TeamRole } from "@/lib/programs"
import { createClient } from "@/lib/supabase/server"

type RosterRow = { product_id: string; profile_id: string; display_name: string; team_role: TeamRole }

/** Who works on a product. Team members see it and can post updates in their member area. */
export async function ProductTeam({ productId }: { productId: string }) {
  const supabase = await createClient()
  const [{ data: roster }, { data: candidates }] = await Promise.all([
    supabase.rpc("team_roster"),
    supabase.rpc("team_candidates"),
  ])
  const team = ((roster ?? []) as RosterRow[]).filter((r) => r.product_id === productId)

  return (
    <section className="border-t border-ftc-line pt-8">
      <h2 className="text-xl font-bold text-ftc-ink">Nhóm thực hiện</h2>
      <p className="mt-2 text-base text-ftc-muted">Thành viên trong nhóm thấy sản phẩm và đăng tiến độ trong khu vực thành viên.</p>
      {team.length > 0 && (
        <ul className="mt-4 divide-y divide-ftc-line rounded-ftc-card border border-ftc-line bg-ftc-surface">
          {team.map((m) => (
            <li key={m.profile_id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
              <span>
                <span className="block text-base font-bold text-ftc-ink">{m.display_name}</span>
                <span className="block text-sm text-ftc-muted">{TEAM_ROLES[m.team_role]}</span>
              </span>
              <ActionForm action={removeTeamMember.bind(null, productId, m.profile_id)} submit="Xoá khỏi nhóm" tone="outline" className="space-y-2" />
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={saveTeamMember.bind(null, productId)} submit="Thêm hoặc đổi vai trò" tone="outline" className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Thành viên">
            <select name="profile_id" required defaultValue="" className={INPUT}>
              <option value="" disabled>
                Chọn…
              </option>
              {((candidates ?? []) as { id: string; display_name: string }[]).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.display_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Vai trò">
            <select name="team_role" defaultValue="member" className={INPUT}>
              {Object.entries(TEAM_ROLES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </ActionForm>
    </section>
  )
}
