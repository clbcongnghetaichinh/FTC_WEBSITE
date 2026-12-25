import "server-only"
import { achievements as defaultAchievements, type Achievement } from "@/lib/achievements"
import { activities as defaultActivities, type Activity } from "@/lib/activities"
import type { JobOpening, Partner, Product } from "@/lib/programs"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createPublicClient } from "@/lib/supabase/public"

// Content of the public pages. Without a database (or if it can't be reached), the pages still
// work: activities and achievements fall back to the lists in lib/, everything else is empty.

type Result<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>

async function read<T>(name: string, fallback: T, query: (db: ReturnType<typeof createPublicClient>) => Result<T>) {
  if (!isSupabaseConfigured) return fallback
  try {
    const { data, error } = await query(createPublicClient())
    if (!error) return data ?? fallback
    console.error(`[data] ${name}: ${error.message}`)
  } catch (e) {
    console.error(`[data] ${name}:`, e)
  }
  return fallback
}

const PRODUCT_COLUMNS = "id, slug, name, tagline, problem, description, stage, cycle, demo_url, image_url, lesson"

export function getSettings() {
  return read("settings", { ideas_open: false, proposals_open: false }, (db) =>
    db.from("site_settings").select("ideas_open, proposals_open").maybeSingle(),
  )
}

export function getProducts() {
  return read<Product[]>("products", [], (db) =>
    db.from("products").select(PRODUCT_COLUMNS).eq("published", true).order("created_at", { ascending: false }).returns<Product[]>(),
  )
}

export function getProduct(slug: string) {
  return read<Product | null>("product", null, (db) =>
    db.from("products").select(PRODUCT_COLUMNS).eq("published", true).eq("slug", slug).maybeSingle<Product>(),
  )
}

export function getPartners() {
  return read<Partner[]>("partners", [], (db) =>
    db.from("partners").select("id, name, description, website_url, logo_url").eq("published", true).order("sort_order").order("name").returns<Partner[]>(),
  )
}

export function getJobs() {
  return read<JobOpening[]>("jobs", [], (db) =>
    db
      .from("job_openings")
      .select("id, title, kind, location, description, apply_url, deadline, partners(name)")
      .eq("published", true)
      .order("deadline", { nullsFirst: false })
      .returns<JobOpening[]>(),
  )
}

type ActivityRow = Omit<Activity, "image" | "featured" | "registerHref"> & {
  image_url: string
  featured: boolean
  register_url: string | null
}

export async function getActivities(): Promise<Activity[]> {
  const rows = await read<ActivityRow[] | null>("activities", null, (db) =>
    db
      .from("site_activities")
      .select("id, category, title, description, image_url, poster, featured, register_url")
      .eq("published", true)
      .order("sort_order")
      .returns<ActivityRow[]>(),
  )
  if (!rows) return defaultActivities
  return rows.map(({ image_url, register_url, ...a }) => ({ ...a, image: image_url, registerHref: register_url ?? undefined }))
}

type AchievementRow = Omit<Achievement, "date" | "image"> & { date_label: string | null; image_url: string | null }

export async function getAchievements(): Promise<Achievement[]> {
  const rows = await read<AchievementRow[] | null>("achievements", null, (db) =>
    db
      .from("site_achievements")
      .select("id, year, date_label, category, title, description, image_url")
      .eq("published", true)
      .order("year", { ascending: false })
      .returns<AchievementRow[]>(),
  )
  if (!rows) return defaultAchievements
  return rows.map(({ date_label, image_url, ...a }) => ({ ...a, date: date_label ?? undefined, image: image_url ?? undefined }))
}
