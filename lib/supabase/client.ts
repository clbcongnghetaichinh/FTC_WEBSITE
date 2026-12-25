"use client"

import { createBrowserClient } from "@supabase/ssr"
import { authCookie, supabaseAnonKey, supabaseUrl } from "./config"

export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey, { cookieOptions: authCookie })
}
