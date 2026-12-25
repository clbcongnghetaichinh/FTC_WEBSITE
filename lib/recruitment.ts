// Settings for the Ứng tuyển page. To open a recruitment round:
//   1. set `open` to true,
//   2. set `roundName`, `deadline` and `formUrl` (e.g. a Google Form link),
//   3. check `steps` matches this round's process.
export const recruitment = {
  open: false,
  roundName: "", // e.g. "Tuyển thành viên Gen 6"
  deadline: "", // e.g. "23:59 ngày 15/09/2026"
  formUrl: "", // the registration form link

  // TODO: confirm these steps with the club before opening a round.
  steps: [
    { title: "Điền đơn đăng ký", description: "Gửi thông tin cá nhân và ban muốn tham gia qua biểu mẫu trực tuyến." },
    { title: "Phỏng vấn", description: "Trao đổi với ban điều hành và trưởng ban về động lực và kỹ năng của bạn." },
    { title: "Nhận kết quả", description: "Kết quả được gửi qua email và công bố trên fanpage FTC." },
  ],
}

// Kept from the previous Ứng tuyển page.
export const joinBenefits = [
  { title: "Học hỏi & phát triển", description: "Tham gia workshop, cuộc thi và dự án thực tế để nâng cao kỹ năng." },
  { title: "Mạng lưới kết nối", description: "Kết nối với cộng đồng FinTech và các chuyên gia trong ngành." },
  { title: "Cơ hội nghề nghiệp", description: "Tiếp cận cơ hội việc làm và thực tập tại doanh nghiệp đồng hành." },
]
