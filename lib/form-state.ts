/** What a form shows after sending: null before the first try. */
export type FormState = { ok: boolean; message: string } | null

export const fail = (message: string): FormState => ({ ok: false, message })
export const done = (message: string): FormState => ({ ok: true, message })

/** A trimmed text value from a form. */
export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim()

export const isUuid = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)

/** Turns a database error into something the person filling in the form can act on. */
export function explainDbError(error: { code?: string; message: string }): FormState {
  if (error.message.includes("published_needs_confirmation"))
    return fail("Chưa thể hiển thị: hãy đánh dấu doanh nghiệp đã xác nhận vị trí này trước.")
  if (error.code === "23505") return fail("Giá trị này đã được dùng. Hãy chọn đường dẫn hoặc mục khác.")
  if (error.code === "23514") return fail("Có mục chưa đúng định dạng hoặc quá dài. Hãy kiểm tra lại các ô.")
  if (error.code === "42501") return fail("Tài khoản của bạn không có quyền thực hiện việc này.")
  console.error(`[db] ${error.code}: ${error.message}`)
  return fail("Chưa lưu được. Hãy thử lại sau ít phút.")
}
