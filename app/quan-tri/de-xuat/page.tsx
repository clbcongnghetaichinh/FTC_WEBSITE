import { Handshake } from "lucide-react"
import { deleteProposal, updateProposal } from "@/app/quan-tri/actions"
import { ActionForm } from "@/components/admin/action-form"
import { AdminHeading, Badge, LoadError } from "@/components/admin/admin-ui"
import { Field } from "@/components/site/form"
import { INPUT } from "@/components/site/input-class"
import { EmptyState } from "@/components/site/ui"
import { requireRole } from "@/lib/members"
import { formatTimestamp, PROPOSAL_INTERESTS, PROPOSAL_STATUSES, type ProposalInterest, type ProposalStatus } from "@/lib/programs"
import { PARTNER_ROLES } from "@/lib/roles"
import { createClient } from "@/lib/supabase/server"

type Proposal = {
  id: string
  company: string
  contact_name: string
  email: string
  phone: string | null
  interest: ProposalInterest
  message: string
  status: ProposalStatus
  internal_note: string | null
  created_at: string
}

export default async function ProposalsAdminPage() {
  await requireRole(PARTNER_ROLES, "/quan-tri/de-xuat")
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("partner_proposals")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Proposal[]>()

  return (
    <>
      <AdminHeading title="Đề xuất hợp tác" description="Doanh nghiệp gửi từ trang Doanh nghiệp. Chỉ người phụ trách doanh nghiệp và quản trị viên xem được." />
      {error ? (
        <LoadError />
      ) : !data.length ? (
        <EmptyState icon={<Handshake className="h-8 w-8" />} message="Chưa có đề xuất nào. Mở biểu mẫu trong mục Cài đặt (cần quản trị viên)." />
      ) : (
        <ul className="space-y-4">
          {data.map((p) => (
            <li key={p.id}>
              <details className="rounded-ftc-card border border-ftc-line bg-ftc-surface">
                <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-3 px-6 py-4">
                  <span>
                    <span className="block text-base font-bold text-ftc-ink">{p.company}</span>
                    <span className="block text-sm text-ftc-muted">
                      {PROPOSAL_INTERESTS[p.interest]} · {formatTimestamp(p.created_at)}
                    </span>
                  </span>
                  <Badge tone={p.status === "new" ? "wait" : p.status === "confirmed" ? "good" : "neutral"}>{PROPOSAL_STATUSES[p.status]}</Badge>
                </summary>
                <div className="space-y-6 border-t border-ftc-line p-6">
                  <p className="break-words text-base text-ftc-muted">
                    <span className="font-bold text-ftc-ink">{p.contact_name}</span> ·{" "}
                    <a href={`mailto:${p.email}`} className="text-ftc-primary underline underline-offset-4">
                      {p.email}
                    </a>
                    {p.phone && ` · ${p.phone}`}
                  </p>
                  <p className="max-w-prose whitespace-pre-line break-words text-base text-ftc-ink">{p.message}</p>
                  <ActionForm action={updateProposal.bind(null, p.id)} submit="Lưu">
                    <Field label="Trạng thái">
                      <select name="status" defaultValue={p.status} className={INPUT}>
                        {Object.entries(PROPOSAL_STATUSES).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Ghi chú nội bộ" optional>
                      <textarea name="internal_note" rows={3} maxLength={2000} defaultValue={p.internal_note ?? ""} className={INPUT} />
                    </Field>
                  </ActionForm>
                  <ActionForm
                    action={deleteProposal.bind(null, p.id)}
                    submit="Xoá đề xuất"
                    tone="danger"
                    confirm={`Xoá đề xuất của "${p.company}"? Không thể khôi phục.`}
                    className="space-y-4"
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
