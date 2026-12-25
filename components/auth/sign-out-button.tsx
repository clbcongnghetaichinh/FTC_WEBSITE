"use client"

import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

export function SignOutButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={async () => {
        await createClient().auth.signOut()
        router.replace("/dang-nhap")
        router.refresh()
      }}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-ftc-sm border border-ftc-border px-6 text-base font-bold text-ftc-ink transition-colors duration-150 ease-out hover:border-ftc-primary hover:text-ftc-primary sm:w-auto"
    >
      Đăng xuất
    </button>
  )
}
