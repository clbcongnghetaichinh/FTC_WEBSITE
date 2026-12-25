"use server"

import { done, fail, text, type FormState } from "@/lib/form-state"
import { PROPOSAL_INTERESTS } from "@/lib/programs"
import { getSettings } from "@/lib/public-data"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createPublicClient } from "@/lib/supabase/public"

const THANKS = "Đã gửi đề xuất. FTC sẽ liên hệ qua email bạn để lại."

export async function sendProposal(_: FormState, form: FormData): Promise<FormState> {
  // Hidden from people; only automated senders fill it in.
  if (text(form, "website")) return done(THANKS)

  const company = text(form, "company")
  const contactName = text(form, "contact_name")
  const email = text(form, "email")
  const phone = text(form, "phone")
  const interest = text(form, "interest")
  const message = text(form, "message")
  if (company.length < 2 || company.length > 160) return fail("Hãy nhập tên doanh nghiệp.")
  if (contactName.length < 2 || contactName.length > 120) return fail("Hãy nhập tên người liên hệ.")
  if (email.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Email chưa đúng. Hãy kiểm tra lại, ví dụ ten@congty.vn.")
  if (phone.length > 30) return fail("Số điện thoại quá dài.")
  if (!(interest in PROPOSAL_INTERESTS)) return fail("Hãy chọn nội dung muốn hợp tác.")
  if (message.length < 10 || message.length > 3000) return fail("Lời nhắn cần từ 10 đến 3000 ký tự.")
  if (form.get("consent") !== "on") return fail("Hãy đồng ý để FTC lưu thông tin liên hệ và phản hồi bạn.")

  if (!isSupabaseConfigured || !(await getSettings()).proposals_open) return fail("Biểu mẫu hiện đang đóng.")
  const { error } = await createPublicClient()
    .from("partner_proposals")
    .insert({ company, contact_name: contactName, email, phone: phone || null, interest, message })
  if (error) {
    if (error.code === "P0429") return fail("Đang có quá nhiều đề xuất cùng lúc. Hãy thử lại sau một giờ.")
    console.error(`[proposal] ${error.code}: ${error.message}`)
    return fail("Chưa gửi được. Hãy thử lại sau ít phút.")
  }
  return done(THANKS)
}
