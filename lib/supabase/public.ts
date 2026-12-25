import { createClient } from "@supabase/supabase-js"
import { supabaseAnonKey, supabaseUrl } from "./config"

/** Reads what any visitor may see. Uses no login cookies, so public pages can stay cached. */
export function createPublicClient() {
  return createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } })
}
