import { saveSettings } from "@/app/quan-tri/actions"
import { ActionForm } from "@/components/admin/action-form"
import { AdminHeading, LoadError } from "@/components/admin/admin-ui"
import { RecordFields } from "@/components/admin/record-fields"
import { requireRole } from "@/lib/members"
import { ADMIN_ROLES } from "@/lib/roles"
import { createClient } from "@/lib/supabase/server"

export default async function SettingsPage() {
  await requireRole(ADMIN_ROLES, "/quan-tri/cai-dat")
  const supabase = await createClient()
  const { data } = await supabase.from("site_settings").select("ideas_open, proposals_open").maybeSingle()

  return (
    <>
      <AdminHeading title="Cài đặt" description="Mở hoặc đóng các biểu mẫu trên website." />
      {!data ? (
        <LoadError />
      ) : (
        <ActionForm action={saveSettings} submit="Lưu cài đặt" className="max-w-2xl space-y-6">
          <RecordFields
            record={data}
            fields={[
              { name: "ideas_open", label: "Nhận ý tưởng Product Lab", type: "checkbox", hint: "Thành viên đã được xác nhận có thể gửi ý tưởng." },
              { name: "proposals_open", label: "Nhận đề xuất hợp tác", type: "checkbox", hint: "Ai cũng có thể gửi từ trang Doanh nghiệp. Chỉ mở khi có người theo dõi và phản hồi." },
            ]}
          />
        </ActionForm>
      )}
    </>
  )
}
