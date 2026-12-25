export const ACHIEVEMENT_CATEGORIES = ["Nghiên cứu khoa học", "Cuộc thi học thuật", "Hoạt động CLB"] as const

export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number]

export type Achievement = {
  id: string
  year: number
  date?: string
  category: AchievementCategory
  title: string
  description: string
  image?: string
}

// Club-wide figures, as stated on the previous Hoạt động page.
export const achievementStats = [
  { value: "~35", label: "chương trình trong 4 năm" },
  { value: "3.000+", label: "sinh viên cộng đồng" },
  { value: "52", label: "tổ chức đồng hành" },
  { value: "~2.000", label: "thí sinh ATTACKER sau 3 mùa" },
]

// Only milestones with a known year from the club's own pages are listed.
// TODO: add the club's real awards and research results here, one entry per milestone.
export const achievements: Achievement[] = [
  {
    id: "attacker-2024-final",
    year: 2024,
    category: "Cuộc thi học thuật",
    title: "Chung kết cuộc thi ATTACKER 2024",
    description:
      "Cuộc thi về giao dịch thuật toán trên thị trường chứng khoán Việt Nam. Sau 3 mùa, cuộc thi đã thu hút gần 2.000 thí sinh từ khoảng 50 trường.",
    image:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/482266430_1041617031327391_4459620123367072825_n.jpg-RaWjvbXEsJhtThYouH797qRJwyhWFF.jpeg",
  },
  {
    id: "founded",
    year: 2020,
    date: "Tháng 11/2020",
    category: "Hoạt động CLB",
    title: "Thành lập Câu lạc bộ Công nghệ – Tài chính",
    description:
      "FTC được thành lập trực thuộc Khoa Tài chính – Ngân hàng, Trường Đại học Kinh tế – Luật, ĐHQG-HCM.",
  },
]
