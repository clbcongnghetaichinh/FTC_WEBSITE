import Link from "next/link"
import { notFound } from "next/navigation"
import { Inbox } from "lucide-react"
import { AdminHeading, Badge, LoadError } from "@/components/admin/admin-ui"
import { EmptyState, OutlineLink, SolidLink } from "@/components/site/ui"
import { findResource } from "@/lib/admin/resources"
import { requireRole } from "@/lib/members"
import { createClient } from "@/lib/supabase/server"

export default async function RecordListPage({ params }: { params: Promise<{ resource: string }> }) {
  const resource = findResource((await params).resource)
  if (!resource) notFound()
  await requireRole(resource.roles, `/quan-tri/${resource.key}`)

  const supabase = await createClient()
  const { data, error } = await supabase
    .from(resource.table)
    .select("*")
    .order(resource.orderBy.column, { ascending: resource.orderBy.ascending })
    .returns<Record<string, unknown>[]>()

  const detail = resource.fields.find((f) => f.name === resource.detailField)
  const newHref = `/quan-tri/${resource.key}/moi`

  return (
    <>
      <AdminHeading title={resource.title} action={<SolidLink href={newHref}>Thêm {resource.singular}</SolidLink>} />
      {error ? (
        <LoadError />
      ) : !data?.length ? (
        <EmptyState
          icon={<Inbox className="h-8 w-8" />}
          message={`Chưa có ${resource.singular} nào.`}
          action={<OutlineLink href={newHref}>Thêm {resource.singular} đầu tiên</OutlineLink>}
        />
      ) : (
        <ul className="divide-y divide-ftc-line rounded-ftc-card border border-ftc-line bg-ftc-surface">
          {data.map((row) => {
            const raw = detail ? row[detail.name] : null
            const shown = detail?.options?.find((o) => o.value === raw)?.label ?? raw
            return (
              <li key={String(row.id)}>
                <Link
                  href={`/quan-tri/${resource.key}/${encodeURIComponent(String(row.id))}`}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-3 px-6 py-4 transition-colors duration-150 ease-out hover:bg-ftc-navy-soft"
                >
                  <span className="min-w-0">
                    <span className="block text-base font-bold text-ftc-ink">{String(row[resource.titleField])}</span>
                    {shown != null && <span className="block break-words text-sm text-ftc-muted">{String(shown)}</span>}
                  </span>
                  {resource.hasPublished && (row.published ? <Badge tone="good">Đang hiển thị</Badge> : <Badge>Đang ẩn</Badge>)}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
