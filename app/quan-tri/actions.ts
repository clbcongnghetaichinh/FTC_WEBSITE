"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { findResource, type AdminField } from "@/lib/admin/resources"
import { done, explainDbError, fail, isUuid, text, type FormState } from "@/lib/form-state"
import { requireRole } from "@/lib/members"
import { IDEA_CRITERIA, IDEA_STATUSES, PROPOSAL_STATUSES, TEAM_ROLES } from "@/lib/programs"
import { ADMIN_ROLES, LAB_ROLES, MEMBER_ROLES, PARTNER_ROLES } from "@/lib/roles"
import { createClient } from "@/lib/supabase/server"

// Every action checks the role first; the database checks it again with its own rules.

const refreshSite = () => revalidatePath("/", "layout")

const LINK = /^https?:\/\/\S+$/i
const IMAGE = /^(https?:\/\/\S+|\/[^/\s]\S*)$/i
const APPLY = /^(https?:\/\/\S+|mailto:\S+@\S+)$/i

function readField(field: AdminField, form: FormData): { value: unknown } | { error: string } {
  if (field.type === "checkbox") return { value: form.get(field.name) === "on" }
  const value = text(form, field.name)
  const say = (problem: string) => ({ error: `${field.label}: ${problem}` })
  if (!value) {
    if (field.required) return say("chưa có nội dung.")
    return { value: field.type === "number" ? (field.defaultValue ?? null) : null }
  }
  if (field.max && value.length > field.max) return say(`tối đa ${field.max} ký tự.`)
  switch (field.type) {
    case "number":
      return /^-?\d{1,6}$/.test(value) ? { value: Number(value) } : say("cần là số nguyên.")
    case "slug":
      return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) ? { value } : say("chỉ dùng chữ thường không dấu, số và dấu gạch nối.")
    case "link":
      return LINK.test(value) ? { value } : say("cần bắt đầu bằng https://")
    case "image":
      return IMAGE.test(value) ? { value } : say("cần bắt đầu bằng https:// hoặc /")
    case "apply":
      return APPLY.test(value) ? { value } : say("cần bắt đầu bằng https:// hoặc mailto:")
    case "select":
      return !field.options || field.options.some((o) => o.value === value) ? { value } : say("lựa chọn không hợp lệ.")
    default:
      return { value }
  }
}

export async function saveRecord(key: string, id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const resource = findResource(key)
  if (!resource) return fail("Không tìm thấy mục này.")
  await requireRole(resource.roles)

  const row: Record<string, unknown> = {}
  for (const field of resource.fields) {
    const result = readField(field, form)
    if ("error" in result) return fail(result.error)
    row[field.name] = result.value
  }

  const supabase = await createClient()
  const { data, error } = id
    ? await supabase.from(resource.table).update(row).eq("id", id).select("id")
    : await supabase.from(resource.table).insert(row).select("id")
  if (error) return explainDbError(error)
  if (!data?.length) return fail("Mục này không còn tồn tại hoặc bạn không có quyền sửa.")

  refreshSite()
  if (!id) redirect(`/quan-tri/${key}/${data[0].id}?moi=1`)
  return done("Đã lưu.")
}

export async function deleteRecord(key: string, id: string, _: FormState): Promise<FormState> {
  const resource = findResource(key)
  if (!resource) return fail("Không tìm thấy mục này.")
  await requireRole(resource.roles)
  const supabase = await createClient()
  const { data, error } = await supabase.from(resource.table).delete().eq("id", id).select("id")
  if (error) return explainDbError(error)
  if (!data?.length) return fail("Mục này không còn tồn tại hoặc bạn không có quyền xoá.")
  refreshSite()
  redirect(`/quan-tri/${key}`)
}

export async function saveTeamMember(productId: string, _: FormState, form: FormData): Promise<FormState> {
  await requireRole(LAB_ROLES)
  const profileId = text(form, "profile_id")
  const teamRole = text(form, "team_role")
  if (!isUuid(profileId)) return fail("Hãy chọn một thành viên.")
  if (!(teamRole in TEAM_ROLES)) return fail("Hãy chọn vai trò.")
  const supabase = await createClient()
  const { error } = await supabase
    .from("product_members")
    .upsert({ product_id: productId, profile_id: profileId, team_role: teamRole })
  if (error) return explainDbError(error)
  revalidatePath("/quan-tri", "layout")
  return done("Đã cập nhật nhóm.")
}

export async function removeTeamMember(productId: string, profileId: string, _: FormState): Promise<FormState> {
  await requireRole(LAB_ROLES)
  const supabase = await createClient()
  const { error } = await supabase.from("product_members").delete().eq("product_id", productId).eq("profile_id", profileId)
  if (error) return explainDbError(error)
  revalidatePath("/quan-tri", "layout")
  return done("Đã xoá khỏi nhóm.")
}

export async function reviewIdea(id: string, _: FormState, form: FormData): Promise<FormState> {
  await requireRole(LAB_ROLES)
  const status = text(form, "status")
  if (!(status in IDEA_STATUSES)) return fail("Hãy chọn trạng thái.")
  const scores: Record<string, number | null> = {}
  for (const c of IDEA_CRITERIA) {
    const value = text(form, c.key)
    if (value && (!/^\d{1,2}$/.test(value) || Number(value) > c.max)) return fail(`${c.label}: điểm từ 0 đến ${c.max}.`)
    scores[c.key] = value ? Number(value) : null
  }
  const feedback = text(form, "feedback")
  if (feedback.length > 2000) return fail("Nhận xét tối đa 2000 ký tự.")
  if ((status === "selected" || status === "declined") && !feedback) return fail("Hãy viết nhận xét để tác giả hiểu kết quả.")

  const supabase = await createClient()
  const { error } = await supabase.rpc("review_idea", {
    idea: id,
    new_status: status,
    need: scores.score_need,
    feasible: scores.score_feasible,
    fintech: scores.score_fintech,
    commitment: scores.score_commitment,
    note: feedback || null,
  })
  if (error) return explainDbError(error)
  revalidatePath("/quan-tri", "layout")
  return done("Đã lưu đánh giá. Tác giả thấy trạng thái và nhận xét trong khu vực thành viên.")
}

export async function promoteIdea(id: string, _: FormState): Promise<FormState> {
  await requireRole(LAB_ROLES)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("promote_idea", { idea: id })
  if (error) return error.code === "P0002" ? fail("Hãy lưu trạng thái Được chọn trước.") : explainDbError(error)
  revalidatePath("/quan-tri", "layout")
  redirect(`/quan-tri/san-pham/${data}`)
}

export async function updateProposal(id: string, _: FormState, form: FormData): Promise<FormState> {
  await requireRole(PARTNER_ROLES)
  const status = text(form, "status")
  if (!(status in PROPOSAL_STATUSES)) return fail("Hãy chọn trạng thái.")
  const note = text(form, "internal_note")
  if (note.length > 2000) return fail("Ghi chú tối đa 2000 ký tự.")
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("partner_proposals")
    .update({ status, internal_note: note || null })
    .eq("id", id)
    .select("id")
  if (error) return explainDbError(error)
  if (!data?.length) return fail("Đề xuất này không còn tồn tại.")
  revalidatePath("/quan-tri", "layout")
  return done("Đã lưu.")
}

export async function deleteProposal(id: string, _: FormState): Promise<FormState> {
  await requireRole(PARTNER_ROLES)
  const supabase = await createClient()
  const { error } = await supabase.from("partner_proposals").delete().eq("id", id)
  if (error) return explainDbError(error)
  revalidatePath("/quan-tri", "layout")
  return done("Đã xoá.")
}

export async function setRole(profileId: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole(ADMIN_ROLES)
  if (profileId === me.user.id) return fail("Bạn không thể tự đổi vai trò của mình.")
  const role = text(form, "role")
  if (!(MEMBER_ROLES as readonly string[]).includes(role)) return fail("Hãy chọn vai trò.")
  const supabase = await createClient()
  const { error } = await supabase.rpc("set_member_role", { target: profileId, new_role: role })
  if (error) return explainDbError(error)
  revalidatePath("/quan-tri", "layout")
  return done("Đã lưu vai trò.")
}

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireRole(ADMIN_ROLES)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("site_settings")
    .update({ ideas_open: form.get("ideas_open") === "on", proposals_open: form.get("proposals_open") === "on" })
    .eq("id", true)
    .select("id")
  if (error) return explainDbError(error)
  if (!data?.length) return fail("Chưa có bảng cài đặt. Hãy chạy file 0002_programs_and_admin.sql trong Supabase.")
  refreshSite()
  return done("Đã lưu cài đặt.")
}
