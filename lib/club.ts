// Club content for the "Về FTC" page. Text comes from the previous Thông tin and Cơ cấu pages.

export const clubIntro = {
  summary:
    "Câu lạc bộ Công nghệ – Tài chính (FTC) trực thuộc Khoa Tài chính – Ngân hàng, Trường Đại học Kinh tế – Luật, ĐHQG-HCM. FTC được thành lập vào tháng 11/2020 dưới sự hướng dẫn của ThS. NCS Phan Huy Tâm cùng đội ngũ sinh viên yêu thích lĩnh vực công nghệ tài chính.",
  pillars: [
    {
      title: "Sứ mệnh",
      description:
        "Mang lại giá trị thiết thực cho sinh viên thông qua hệ sinh thái học thuật – thực hành – kết nối nghề nghiệp trong lĩnh vực công nghệ tài chính.",
    },
    {
      title: "Giá trị cốt lõi",
      description: "Giáo dục – Kết nối – Chia sẻ, theo phương châm Thống nhất – Vượt trội – Tiên phong.",
    },
    {
      title: "Tầm nhìn",
      description:
        "Đến 2030, trở thành cộng đồng sinh viên yêu thích công nghệ tài chính lớn nhất Việt Nam; đến 2033, mở rộng mạng lưới hợp tác sinh viên – doanh nghiệp trong khu vực Đông Nam Á.",
    },
  ],
}

export const board = {
  title: "Chủ nhiệm và Phó chủ nhiệm",
  description:
    "Điều hành chung, hoạch định chiến lược; phê duyệt kế hoạch – ngân sách – nhân sự; đối ngoại cấp Câu lạc bộ.",
  // Set to an image in public/ when the board's group photo is ready.
  photo: undefined as string | undefined,
}

export type Department = {
  id: string
  name: string
  description: string
  photo?: string
}

export const departments: Department[] = [
  { id: "hoc-thuat", name: "Ban Học thuật", description: "Nội dung chuyên môn FinTech: tài liệu, workshop, đề thi và tập huấn kỹ năng." },
  { id: "su-kien", name: "Ban Sự kiện", description: "Lên ý tưởng, kịch bản và điều phối chương trình; đầu mối liên hệ sự kiện." },
  { id: "truyen-thong", name: "Ban Truyền thông", description: "Fanpage, nội dung, thiết kế ấn phẩm, chụp ảnh và ghi hình." },
  { id: "tai-chinh-ca-nhan", name: "Ban Tài chính cá nhân", description: "Giáo dục tài chính cá nhân qua boardgame MoneyWe và chuỗi FTCCN Sharing." },
  { id: "nhan-su", name: "Ban Nhân sự", description: "Văn hóa – nội quy, phân công nhân sự, hậu cần và theo dõi quỹ minh bạch." },
]

export type Member = { name: string; role: string; photo?: string }

export type Term = {
  id: string
  label: string
  board: Member[]
  // Keyed by department id.
  departments: Record<string, Member[]>
}

// TODO: fill in real names (and optional photos) for each term. Empty lists show "Đang cập nhật".
export const terms: Term[] = [
  { id: "current", label: "Nhiệm kỳ hiện tại", board: [], departments: {} },
  { id: "previous", label: "Nhiệm kỳ trước", board: [], departments: {} },
]
