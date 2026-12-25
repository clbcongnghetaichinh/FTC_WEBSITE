"use server"

import { revalidatePath } from "next/cache"
import { done, explainDbError, fail, text, type FormState } from "@/lib/form-state"
import { getCurrentMember } from "@/lib/members"
import { createClient } from "@/lib/supabase/server"

export async function postUpdate(productId: string, _: FormState, form: FormData): Promise<FormState> {
  if (!(await getCurrentMember())?.isMember) return fail("Hãy đăng nhập lại bằng tài khoản thành viên.")
  const body = text(form, "body")
  if (body.length < 5 || body.length > 2000) return fail("Cập nhật cần từ 5 đến 2000 ký tự.")
  const supabase = await createClient()
  const { error } = await supabase.from("product_updates").insert({ product_id: productId, body })
  if (error) return explainDbError(error)
  revalidatePath("/thanh-vien")
  return done("Đã đăng cập nhật.")
}
