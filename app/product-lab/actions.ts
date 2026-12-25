"use server"

import { revalidatePath } from "next/cache"
import { done, explainDbError, fail, text, type FormState } from "@/lib/form-state"
import { getCurrentMember } from "@/lib/members"
import { createClient } from "@/lib/supabase/server"

const LIMITS = [
  { name: "title", label: "Tên ý tưởng", min: 5, max: 120 },
  { name: "target_users", label: "Người dùng", min: 5, max: 500 },
  { name: "problem", label: "Vấn đề", min: 10, max: 2000 },
  { name: "solution", label: "Giải pháp", min: 10, max: 2000 },
  { name: "smallest_test", label: "Phép thử nhỏ nhất", min: 5, max: 1000 },
  { name: "team", label: "Nhóm và nguồn lực", min: 0, max: 1000 },
]

export async function submitIdea(_: FormState, form: FormData): Promise<FormState> {
  const member = await getCurrentMember()
  if (!member) return fail("Phiên đăng nhập đã hết. Hãy sao chép nội dung, đăng nhập lại rồi gửi.")
  if (!member.isMember) return fail("Tài khoản của bạn đang chờ xác nhận nên chưa gửi được ý tưởng.")

  const row: Record<string, string | null> = {}
  for (const f of LIMITS) {
    const value = text(form, f.name)
    if (value.length < f.min) return fail(`${f.label}: hãy viết ít nhất ${f.min} ký tự.`)
    if (value.length > f.max) return fail(`${f.label}: tối đa ${f.max} ký tự.`)
    row[f.name] = value || null
  }

  const supabase = await createClient()
  const { data: settings } = await supabase.from("site_settings").select("ideas_open").maybeSingle()
  if (!settings?.ideas_open) return fail("Hiện chưa mở nhận ý tưởng.")
  const { error } = await supabase.from("ideas").insert(row)
  if (error) return explainDbError(error)
  revalidatePath("/thanh-vien")
  return done("Đã gửi ý tưởng. Bạn có thể theo dõi kết quả trong khu vực thành viên.")
}
