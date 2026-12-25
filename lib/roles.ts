// Account roles. The database enforces them (supabase/migrations/0002_programs_and_admin.sql);
// the checks in the website only decide what to show.
export const MEMBER_ROLES = ["guest", "member", "lab_lead", "partner_lead", "admin"] as const
export type MemberRole = (typeof MEMBER_ROLES)[number]

export const ROLE_LABELS: Record<MemberRole, string> = {
  guest: "Chờ xác nhận",
  member: "Thành viên",
  lab_lead: "Trưởng Product Lab",
  partner_lead: "Phụ trách doanh nghiệp",
  admin: "Quản trị viên",
}

export const LAB_ROLES: readonly MemberRole[] = ["lab_lead", "admin"]
export const PARTNER_ROLES: readonly MemberRole[] = ["partner_lead", "admin"]
export const ADMIN_ROLES: readonly MemberRole[] = ["admin"]
/** Everyone who can open some part of the admin area. */
export const STAFF_ROLES: readonly MemberRole[] = ["lab_lead", "partner_lead", "admin"]
