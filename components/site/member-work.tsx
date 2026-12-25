import { Lightbulb } from "lucide-react"
import { postUpdate } from "@/app/thanh-vien/actions"
import { ActionForm } from "@/components/admin/action-form"
import { Badge } from "@/components/admin/admin-ui"
import { Field } from "@/components/site/form"
import { INPUT } from "@/components/site/input-class"
import { IdeaDetails } from "@/components/site/idea-details"
import { EmptyState, OutlineLink, Section, SectionHeading } from "@/components/site/ui"
import { formatTimestamp, IDEA_STATUSES, ideaScore, PRODUCT_STAGES, TEAM_ROLES, type Idea, type Product, type TeamRole } from "@/lib/programs"
import { createClient } from "@/lib/supabase/server"

type Update = { id: string; product_id: string; body: string; created_at: string }
type Roster = { product_id: string; profile_id: string; display_name: string; team_role: TeamRole }

/** A member's own teams and ideas, at the top of the member area. */
export async function MemberWork({ userId }: { userId: string }) {
  const supabase = await createClient()
  const [mine, rosterResult, ideasResult, settings] = await Promise.all([
    supabase.from("product_members").select("product_id").eq("profile_id", userId),
    supabase.rpc("team_roster"),
    supabase.from("ideas").select("*").eq("author_id", userId).order("created_at", { ascending: false }).returns<Idea[]>(),
    supabase.from("site_settings").select("ideas_open").maybeSingle(),
  ])
  const ids = (mine.data ?? []).map((m) => m.product_id as string)
  const roster = (rosterResult.data ?? []) as Roster[]
  const ideas = ideasResult.data ?? []

  const [products, updates] = ids.length
    ? await Promise.all([
        supabase.from("products").select("*").in("id", ids).order("created_at", { ascending: false }).returns<Product[]>(),
        supabase.from("product_updates").select("id, product_id, body, created_at").in("product_id", ids).order("created_at", { ascending: false }).limit(50).returns<Update[]>(),
      ])
    : [{ data: [] as Product[] }, { data: [] as Update[] }]

  return (
    <>
      {products.data?.length ? (
        <Section tone="white">
          <SectionHeading title="Nhóm của tôi" />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            {products.data.map((p) => (
              <article key={p.id} className="rounded-ftc-card border border-ftc-line bg-ftc-surface p-6">
                <Badge>{PRODUCT_STAGES[p.stage]}</Badge>
                <h3 className="mt-3 text-xl font-bold text-ftc-ink">{p.name}</h3>
                <p className="mt-2 text-base text-ftc-muted">
                  {roster
                    .filter((r) => r.product_id === p.id)
                    .map((r) => `${r.display_name} (${TEAM_ROLES[r.team_role].toLowerCase()})`)
                    .join(", ")}
                </p>
                <ActionForm action={postUpdate.bind(null, p.id)} submit="Đăng cập nhật" tone="outline" className="mt-6 space-y-4" resetOnDone>
                  <Field label="Cập nhật tiến độ">
                    <textarea name="body" required rows={3} minLength={5} maxLength={2000} className={INPUT} />
                  </Field>
                </ActionForm>
                <ul className="mt-6 space-y-4">
                  {updates.data
                    ?.filter((u) => u.product_id === p.id)
                    .slice(0, 5)
                    .map((u) => (
                      <li key={u.id} className="border-l-2 border-ftc-line pl-4">
                        <p className="font-mono text-xs text-ftc-muted">{formatTimestamp(u.created_at)}</p>
                        <p className="mt-1 whitespace-pre-line break-words text-base text-ftc-ink">{u.body}</p>
                      </li>
                    ))}
                </ul>
              </article>
            ))}
          </div>
        </Section>
      ) : null}

      <Section tone="ice">
        <SectionHeading title="Ý tưởng của tôi" />
        {ideas.length ? (
          <ul className="space-y-4">
            {ideas.map((idea) => {
              const score = ideaScore(idea)
              return (
                <li key={idea.id}>
                  <details className="rounded-ftc-card border border-ftc-line bg-ftc-surface">
                    <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-3 px-6 py-4">
                      <span className="text-base font-bold text-ftc-ink">{idea.title}</span>
                      <Badge tone={idea.status === "selected" ? "good" : "neutral"}>{IDEA_STATUSES[idea.status]}</Badge>
                    </summary>
                    <div className="space-y-6 border-t border-ftc-line p-6">
                      {idea.feedback && (
                        <div>
                          <p className="font-mono text-xs font-bold text-ftc-primary">Nhận xét{score !== null && ` · ${score}/100 điểm`}</p>
                          <p className="mt-1 max-w-prose whitespace-pre-line text-base text-ftc-ink">{idea.feedback}</p>
                        </div>
                      )}
                      <IdeaDetails idea={idea} />
                    </div>
                  </details>
                </li>
              )
            })}
          </ul>
        ) : (
          !settings.data?.ideas_open && <EmptyState icon={<Lightbulb className="h-8 w-8" />} message="Bạn chưa gửi ý tưởng nào. Product Lab hiện chưa mở nhận ý tưởng." />
        )}
        {settings.data?.ideas_open && (
          <div className="mt-6">
            <OutlineLink href="/product-lab/gui-y-tuong">Gửi ý tưởng</OutlineLink>
          </div>
        )}
      </Section>
    </>
  )
}
