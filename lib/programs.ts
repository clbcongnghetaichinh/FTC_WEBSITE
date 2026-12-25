// Types and labels for Product Lab, partners and job openings.

export const PRODUCT_STAGES = {
  explore: "Khám phá",
  prototype: "Mẫu thử",
  mvp: "MVP",
  user_test: "Thử với người dùng",
  live: "Đang vận hành",
  archived: "Đã dừng",
} as const
export type ProductStage = keyof typeof PRODUCT_STAGES

export const IDEA_STATUSES = {
  submitted: "Đã gửi",
  reviewing: "Đang xem xét",
  selected: "Được chọn",
  declined: "Chưa được chọn",
  archived: "Lưu trữ",
} as const
export type IdeaStatus = keyof typeof IDEA_STATUSES

export const IDEA_CRITERIA = [
  { key: "score_need", label: "Nhu cầu thực tế", max: 35 },
  { key: "score_feasible", label: "Khả thi trong tám tuần", max: 25 },
  { key: "score_fintech", label: "Phù hợp FinTech", max: 20 },
  { key: "score_commitment", label: "Cam kết và khả năng duy trì", max: 20 },
] as const

export const TEAM_ROLES = {
  lead: "Trưởng sản phẩm",
  research: "Nghiên cứu",
  design: "Thiết kế",
  build: "Xây dựng",
  member: "Thành viên",
} as const
export type TeamRole = keyof typeof TEAM_ROLES

export const JOB_KINDS = { internship: "Thực tập", part_time: "Bán thời gian", full_time: "Toàn thời gian" } as const
export type JobKind = keyof typeof JOB_KINDS

export const PROPOSAL_INTERESTS = {
  workshop: "Tổ chức workshop",
  problem: "Đưa ra bài toán thực tế",
  recruiting: "Tuyển dụng, thực tập",
  mentoring: "Cố vấn nhóm sản phẩm",
  sponsor: "Tài trợ",
  other: "Nội dung khác",
} as const
export type ProposalInterest = keyof typeof PROPOSAL_INTERESTS

export const PROPOSAL_STATUSES = {
  new: "Mới",
  contacted: "Đã liên hệ",
  negotiating: "Đang trao đổi",
  confirmed: "Đã chốt",
  closed: "Đã đóng",
} as const
export type ProposalStatus = keyof typeof PROPOSAL_STATUSES

export type Product = {
  id: string
  slug: string
  name: string
  tagline: string
  problem: string | null
  description: string | null
  stage: ProductStage
  cycle: string | null
  demo_url: string | null
  image_url: string | null
  lesson: string | null
}

export type Partner = {
  id: string
  name: string
  description: string | null
  website_url: string | null
  logo_url: string | null
}

export type JobOpening = {
  id: string
  title: string
  kind: JobKind
  location: string | null
  description: string | null
  apply_url: string
  deadline: string | null
  partners: { name: string } | null
}

export type Idea = {
  id: string
  author_id: string
  title: string
  target_users: string
  problem: string
  solution: string
  smallest_test: string
  team: string | null
  status: IdeaStatus
  score_need: number | null
  score_feasible: number | null
  score_fintech: number | null
  score_commitment: number | null
  feedback: string | null
  created_at: string
}

/** Total out of 100, or null until all four criteria are scored. */
export function ideaScore(idea: Idea) {
  const parts = IDEA_CRITERIA.map((c) => idea[c.key])
  return parts.every((p): p is number => p !== null) ? parts.reduce((a, b) => a + b, 0) : null
}

/** "2027-03-05" -> "05/03/2027", without shifting the day between time zones. */
export function formatDay(day: string) {
  return day.slice(0, 10).split("-").reverse().join("/")
}

export function formatTimestamp(value: string) {
  return new Date(value).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
}
