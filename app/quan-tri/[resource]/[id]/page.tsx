import { notFound } from "next/navigation"
import { deleteRecord, saveRecord } from "@/app/quan-tri/actions"
import { ActionForm } from "@/components/admin/action-form"
import { AdminHeading, BackLink, LoadError } from "@/components/admin/admin-ui"
import { ProductTeam } from "@/components/admin/product-team"
import { RecordFields } from "@/components/admin/record-fields"
import { FormMessage } from "@/components/site/form"
import { findResource } from "@/lib/admin/resources"
import { done } from "@/lib/form-state"
import { requireRole } from "@/lib/members"
import { createClient } from "@/lib/supabase/server"

export default async function RecordPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string; id: string }>
  searchParams: Promise<{ moi?: string }>
}) {
  const { resource: key, id: rawId } = await params
  const id = decodeURIComponent(rawId)
  const resource = findResource(key)
  if (!resource) notFound()
  await requireRole(resource.roles, `/quan-tri/${key}`)

  const isNew = id === "moi"
  const supabase = await createClient()
  let record: Record<string, unknown> | null = null
  if (!isNew) {
    const { data, error } = await supabase.from(resource.table).select("*").eq("id", id).maybeSingle()
    if (error && error.code !== "22P02") return <LoadError />
    if (!data) notFound()
    record = data
  }

  let fields = resource.fields
  if (fields.some((f) => f.optionsFrom === "partners")) {
    const { data } = await supabase.from("partners").select("id, name").order("name")
    const options = (data ?? []).map((p) => ({ value: p.id as string, label: p.name as string }))
    fields = fields.map((f) =>
      f.optionsFrom === "partners" ? { ...f, options, hint: options.length ? f.hint : "Hãy thêm doanh nghiệp ở mục Đối tác trước." } : f,
    )
  }

  // Called as a function: the installed React types do not accept async components in JSX.
  const team = !isNew && key === "san-pham" ? await ProductTeam({ productId: id }) : null
  const name = record ? String(record[resource.titleField]) : ""
  return (
    <>
      <BackLink href={`/quan-tri/${key}`}>{resource.title}</BackLink>
      <AdminHeading title={isNew ? `Thêm ${resource.singular}` : name} />
      <div className="max-w-2xl space-y-10">
        {(await searchParams).moi && <FormMessage state={done("Đã thêm. Bạn có thể sửa tiếp bên dưới.")} />}
        <ActionForm action={saveRecord.bind(null, key, isNew ? null : id)} submit="Lưu">
          <RecordFields fields={fields} record={record} />
        </ActionForm>
        {team}
        {!isNew && (
          <section className="border-t border-ftc-line pt-8">
            <h2 className="mb-2 text-xl font-bold text-ftc-ink">Xoá {resource.singular}</h2>
            <p className="mb-4 text-base text-ftc-muted">Không thể khôi phục sau khi xoá. {resource.deleteWarning}</p>
            <ActionForm
              action={deleteRecord.bind(null, key, id)}
              submit={`Xoá ${resource.singular}`}
              tone="danger"
              confirm={`Xoá "${name}"? Không thể khôi phục. ${resource.deleteWarning ?? ""}`}
              className="space-y-4"
            />
          </section>
        )}
      </div>
    </>
  )
}
