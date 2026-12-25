// Supabase project settings come from environment variables (see .env.example).
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

/**
 * This site's own login cookie. The previous site signed every visitor in anonymously under the
 * default name, and those old logins must not count here.
 */
export const authCookie = { name: "ftc-auth" }

/** False until the Supabase variables are set; member pages then show a setup notice. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
