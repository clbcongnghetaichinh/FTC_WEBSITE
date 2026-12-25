import { cache } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { STAFF_ROLES, type MemberRole } from "@/lib/roles"

export type Profile = {
  id: string
  display_name: string
  student_id: string | null
  role: MemberRole
}

/**
 * Who is visiting: null when signed out. `isMember` is true only after an admin has
 * approved the account; `isStaff` when they can open part of the admin area.
 */
export const getCurrentMember = cache(async () => {
  if (!isSupabaseConfigured) return null
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, student_id, role")
    .eq("id", user.id)
    .maybeSingle<Profile>()

  const role = profile?.role ?? "guest"
  return { user, profile, role, isMember: role !== "guest", isStaff: STAFF_ROLES.includes(role) }
})

/** For admin pages: sends visitors without one of `roles` somewhere they can go. */
export async function requireRole(roles: readonly MemberRole[], path = "/quan-tri") {
  const member = await getCurrentMember()
  if (!member) redirect(`/dang-nhap?next=${encodeURIComponent(path)}`)
  if (!roles.includes(member.role)) redirect(member.isStaff ? "/quan-tri" : "/thanh-vien")
  return member
}
