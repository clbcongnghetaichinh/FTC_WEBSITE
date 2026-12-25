import type { NextRequest } from "next/server"
import { updateSession } from "@/lib/supabase/middleware"

export async function middleware(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  // Only the account pages need the login session.
  matcher: ["/thanh-vien/:path*", "/quan-tri/:path*", "/product-lab/gui-y-tuong", "/dang-nhap", "/auth/:path*"],
}
