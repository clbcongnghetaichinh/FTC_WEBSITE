import { Lightbulb } from "lucide-react"
import { promoteIdea, reviewIdea } from "@/app/quan-tri/actions"
import { ActionForm } from "@/components/admin/action-form"
import { AdminHeading, Badge, LoadError } from "@/components/admin/admin-ui"
import { IdeaDetails } from "@/components/site/idea-details"
import { Field } from "@/components/site/form"
import { INPUT } from "@/components/site/input-class"
import { EmptyState } from "@/components/site/ui"
import { requireRole } from "@/lib/members"
import { formatTimestamp, IDEA_CRITERIA, IDEA_STATUSES, ideaScore, type Idea } from "@/lib/programs"
import { LAB_ROLES } from "@/lib/roles"
import { createClient } from "@/lib/supabase/server"

export default async function IdeasAdminPage() {
  await requireRole(LAB_ROLES, "/quan-tri/y-tuong")
  const supabase = await createClient()
  const [ideas, authors] = await Promise.all([
    supabase.from("ideas").select("*").order("created_at", { ascending: false }).returns<Idea[]>(),
    supabase.rpc("idea_authors"),
  ])
  const names = new Map(((authors.data ?? []) as { id: string; display_name: string }[]).map((a) => [a.id, a.display_name]))

  return (
    <>
      <AdminHeading title="Ý tưởng" description="Chấm theo thang 100. Ý tưởng được chọn có thể chuyển thành sản phẩm, tác giả là trưởng sản phẩm." />
      {ideas.error ? (
        <LoadError />
      ) : !ideas.data.length ? (
        <EmptyState icon={<Lightbulb className="h-8 w-8" />} message="Chưa có ý tưởng nào. Mở nhận ý tưởng trong mục Cài đặt (cần quản trị viên)." />
      ) : (
        <ul className="space-y-4">
          {ideas.data.map((idea) => {
            const score = ideaScore(idea)
            return (
              <li key={idea.id}>
                <details className="rounded-ftc-card border border-ftc-line bg-ftc-surface">
                  <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-3 px-6 py-4">
                    <span>
                      <span className="block text-base font-bold text-ftc-ink">{idea.title}</span>
                      <span className="block text-sm text-ftc-muted">
                        {names.get(idea.author_id) ?? "Thành viên"} · {formatTimestamp(idea.created_at)}
                        {score !== null && ` · ${score}/100 điểm`}
                      </span>
                    </span>
                    <Badge tone={idea.status === "selected" ? "good" : idea.status === "submitted" ? "wait" : "neutral"}>
                      {IDEA_STATUSES[idea.status]}
                    </Badge>
                  </summary>
                  <div className="space-y-8 border-t border-ftc-line p-6">
                    <IdeaDetails idea={idea} />
                    <ActionForm action={reviewIdea.bind(null, idea.id)} submit="Lưu đánh giá">
                      <div className="grid gap-4 sm:grid-cols-2">
                        {IDEA_CRITERIA.map((c) => (
                          <Field key={c.key} label={`${c.label} (0–${c.max})`}>
                            <input type="number" name={c.key} min={0} max={c.max} defaultValue={idea[c.key] ?? ""} className={INPUT} />
                          </Field>
                        ))}
                      </div>
                      <Field label="Trạng thái">
                        <select name="status" defaultValue={idea.status} className={INPUT}>
                          {Object.entries(IDEA_STATUSES).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Nhận xét cho tác giả" hint="Tác giả đọc được nội dung này.">
                        <textarea name="feedback" rows={4} maxLength={2000} defaultValue={idea.feedback ?? ""} className={INPUT} />
                      </Field>
                    </ActionForm>
                    {idea.status === "selected" && (
                      <ActionForm action={promoteIdea.bind(null, idea.id)} submit="Mở trang sản phẩm" tone="outline" className="space-y-4" />
                    )}
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
