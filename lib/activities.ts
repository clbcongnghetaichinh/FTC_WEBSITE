export const ACTIVITY_CATEGORIES = [
  "Workshop & Talkshow",
  "Cuộc thi",
  "Nghiên cứu khoa học",
  "Hoạt động nội bộ",
] as const

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]

export type Activity = {
  id: string
  category: ActivityCategory
  title: string
  description: string
  image: string
  poster: "portrait" | "landscape"
  featured?: boolean
  // Shown as an "Đăng ký" button only when set: add the real form link when registration opens.
  registerHref?: string
}

// Content comes from the previous Hoạt động page. Images are stand-ins until the club's own posters are added.
export const activities: Activity[] = [
  {
    id: "fintech-foundations",
    category: "Workshop & Talkshow",
    title: "Chuỗi workshop nền tảng FinTech",
    description:
      "Tổng quan công nghệ tài chính, Blockchain và tiền mã hóa, cùng các chuyên đề xử lý dữ liệu và SQL cho phân tích.",
    image: "/international-fintech-conference-speakers-stage.png",
    poster: "portrait",
    featured: true,
  },
  {
    id: "attacker",
    category: "Cuộc thi",
    title: "Cuộc thi ATTACKER – Algorithmic Trading",
    description:
      "Sân chơi học thuật về giao dịch thuật toán trên thị trường chứng khoán Việt Nam. Sau 3 mùa: gần 2.000 thí sinh từ khoảng 50 trường.",
    image: "/fintech-hackathon-trophy-award-ceremony.png",
    poster: "landscape",
    featured: true,
  },
  {
    id: "research-group",
    category: "Nghiên cứu khoa học",
    title: "Nhóm nghiên cứu sinh viên",
    description: "Reading group, coding hour và diễn đàn tài liệu để trao đổi phương pháp và chia sẻ tiến độ đề tài.",
    image: "/blockchain-banking-application-interface.png",
    poster: "landscape",
    featured: true,
  },
  {
    id: "web3-career",
    category: "Workshop & Talkshow",
    title: "Web3 Career Innovation",
    description: "Sự kiện về xu hướng nghề nghiệp Web3/Blockchain, thu hút hơn 3.000 sinh viên tham gia.",
    image: "/ai-finance-competition-award-ceremony.png",
    poster: "landscape",
  },
  {
    id: "ftccn-sharing",
    category: "Workshop & Talkshow",
    title: "FTCCN Sharing",
    description: "Chuỗi chia sẻ thực tiễn về quản lý tài chính cá nhân và các công cụ công nghệ hỗ trợ.",
    image: "/partnership-certificate-fintech-vietnam.png",
    poster: "landscape",
  },
  {
    id: "members-meetup",
    category: "Hoạt động nội bộ",
    title: "Gặp mặt thành viên FTC",
    description: "Kết nối giữa các ban và chia sẻ công việc theo nhiệm kỳ.",
    image: "/large-group-fintech-community-meeting.png",
    poster: "portrait",
  },
]
