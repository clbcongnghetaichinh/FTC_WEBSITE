import { ACHIEVEMENT_CATEGORIES } from "@/lib/achievements"
import { ACTIVITY_CATEGORIES } from "@/lib/activities"
import { JOB_KINDS, PRODUCT_STAGES } from "@/lib/programs"
import { ADMIN_ROLES, LAB_ROLES, PARTNER_ROLES, type MemberRole } from "@/lib/roles"

// Every kind of content the admin area can edit. The list page, the form and the saving code are
// all driven by this file: to add a field, add the database column and one line here.

type Option = { value: string; label: string }

export type AdminField = {
  name: string
  label: string
  // link: https address · image: https address or a path like /anh.png · apply: https or mailto address
  type: "text" | "textarea" | "number" | "date" | "select" | "checkbox" | "link" | "image" | "apply" | "slug"
  required?: boolean
  max?: number
  hint?: string
  options?: Option[]
  // Choices loaded from the database instead of `options`.
  optionsFrom?: "partners"
  defaultValue?: string | number | boolean
}

export type AdminResource = {
  key: string
  table: string
  title: string
  singular: string
  roles: readonly MemberRole[]
  titleField: string
  // Field shown under the title in the list.
  detailField?: string
  hasPublished: boolean
  orderBy: { column: string; ascending: boolean }
  deleteWarning?: string
  fields: AdminField[]
}

const toOptions = (labels: Record<string, string>): Option[] => Object.entries(labels).map(([value, label]) => ({ value, label }))
const same = (values: readonly string[]): Option[] => values.map((value) => ({ value, label: value }))

const PUBLISHED: AdminField = { name: "published", label: "Hiển thị trên website", type: "checkbox" }
const IMAGE_HINT = "Địa chỉ https://… hoặc ảnh có sẵn trong thư mục public, ví dụ /mascot/dung.webp"

export const ADMIN_RESOURCES: AdminResource[] = [
  {
    key: "san-pham",
    table: "products",
    title: "Sản phẩm",
    singular: "sản phẩm",
    roles: LAB_ROLES,
    titleField: "name",
    detailField: "stage",
    hasPublished: true,
    orderBy: { column: "created_at", ascending: false },
    deleteWarning: "Nhóm và các cập nhật tiến độ của sản phẩm cũng bị xoá.",
    fields: [
      { name: "name", label: "Tên sản phẩm", type: "text", required: true, max: 120 },
      { name: "slug", label: "Đường dẫn", type: "slug", required: true, max: 80, hint: "Chữ thường không dấu, số và dấu gạch nối, ví dụ hoc-du-lieu" },
      { name: "tagline", label: "Mô tả một câu", type: "text", required: true, max: 200 },
      { name: "stage", label: "Giai đoạn", type: "select", required: true, options: toOptions(PRODUCT_STAGES), defaultValue: "explore" },
      { name: "cycle", label: "Chu kỳ", type: "text", max: 60, hint: "Ví dụ: Chu kỳ 1/2027" },
      { name: "problem", label: "Vấn đề", type: "textarea", max: 3000 },
      { name: "description", label: "Giải pháp", type: "textarea", max: 5000 },
      { name: "demo_url", label: "Liên kết dùng thử", type: "link" },
      { name: "image_url", label: "Ảnh", type: "image", hint: IMAGE_HINT },
      { name: "lesson", label: "Bài học rút ra", type: "textarea", max: 3000, hint: "Nên có khi dừng hoặc kết thúc sản phẩm." },
      PUBLISHED,
    ],
  },
  {
    key: "doi-tac",
    table: "partners",
    title: "Đối tác",
    singular: "đối tác",
    roles: PARTNER_ROLES,
    titleField: "name",
    detailField: "website_url",
    hasPublished: true,
    orderBy: { column: "sort_order", ascending: true },
    deleteWarning: "Mọi vị trí tuyển dụng của đối tác này cũng bị xoá.",
    fields: [
      { name: "name", label: "Tên doanh nghiệp", type: "text", required: true, max: 160 },
      { name: "description", label: "Giới thiệu", type: "textarea", max: 600 },
      { name: "website_url", label: "Website", type: "link" },
      { name: "logo_url", label: "Logo", type: "image", hint: IMAGE_HINT },
      { name: "sort_order", label: "Thứ tự hiển thị", type: "number", defaultValue: 0, hint: "Số nhỏ hiện trước." },
      { ...PUBLISHED, hint: "Chỉ bật sau khi doanh nghiệp đã xác nhận hợp tác." },
    ],
  },
  {
    key: "viec-lam",
    table: "job_openings",
    title: "Vị trí tuyển dụng",
    singular: "vị trí",
    roles: PARTNER_ROLES,
    titleField: "title",
    detailField: "kind",
    hasPublished: true,
    orderBy: { column: "created_at", ascending: false },
    fields: [
      { name: "title", label: "Tên vị trí", type: "text", required: true, max: 160 },
      { name: "partner_id", label: "Doanh nghiệp", type: "select", required: true, optionsFrom: "partners" },
      { name: "kind", label: "Hình thức", type: "select", required: true, options: toOptions(JOB_KINDS), defaultValue: "internship" },
      { name: "location", label: "Địa điểm", type: "text", max: 160 },
      { name: "description", label: "Mô tả", type: "textarea", max: 3000 },
      { name: "apply_url", label: "Nơi nhận hồ sơ", type: "apply", required: true, hint: "Liên kết https://… hoặc mailto:email-tuyen-dung" },
      { name: "deadline", label: "Hạn nộp", type: "date", hint: "Vị trí tự ẩn sau ngày này." },
      { name: "confirmed", label: "Doanh nghiệp đã xác nhận vị trí này", type: "checkbox" },
      { ...PUBLISHED, hint: "Chỉ bật được khi vị trí đã được xác nhận." },
    ],
  },
  {
    key: "hoat-dong",
    table: "site_activities",
    title: "Hoạt động",
    singular: "hoạt động",
    roles: ADMIN_ROLES,
    titleField: "title",
    detailField: "category",
    hasPublished: true,
    orderBy: { column: "sort_order", ascending: true },
    fields: [
      { name: "title", label: "Tên hoạt động", type: "text", required: true, max: 160 },
      { name: "category", label: "Loại", type: "select", required: true, options: same(ACTIVITY_CATEGORIES) },
      { name: "description", label: "Mô tả", type: "textarea", required: true, max: 1000 },
      { name: "image_url", label: "Ảnh", type: "image", required: true, hint: IMAGE_HINT },
      { name: "poster", label: "Khổ ảnh", type: "select", required: true, options: [{ value: "landscape", label: "Ngang 16:9" }, { value: "portrait", label: "Dọc 4:5" }] },
      { name: "register_url", label: "Liên kết đăng ký", type: "link", hint: "Để trống thì không hiện nút Đăng ký." },
      { name: "sort_order", label: "Thứ tự hiển thị", type: "number", defaultValue: 0, hint: "Số nhỏ hiện trước." },
      { name: "featured", label: "Đưa lên Trang chủ", type: "checkbox", hint: "Trang chủ hiện tối đa ba hoạt động." },
      { ...PUBLISHED, defaultValue: true },
    ],
  },
  {
    key: "thanh-tich",
    table: "site_achievements",
    title: "Thành tích",
    singular: "thành tích",
    roles: ADMIN_ROLES,
    titleField: "title",
    detailField: "year",
    hasPublished: true,
    orderBy: { column: "year", ascending: false },
    fields: [
      { name: "title", label: "Tên cột mốc", type: "text", required: true, max: 200 },
      { name: "year", label: "Năm", type: "number", required: true },
      { name: "date_label", label: "Thời gian cụ thể", type: "text", max: 60, hint: "Ví dụ: Tháng 11/2020" },
      { name: "category", label: "Loại", type: "select", required: true, options: same(ACHIEVEMENT_CATEGORIES) },
      { name: "description", label: "Mô tả", type: "textarea", required: true, max: 1000 },
      { name: "image_url", label: "Ảnh", type: "image", hint: IMAGE_HINT },
      { ...PUBLISHED, defaultValue: true },
    ],
  },
  {
    key: "bai-noi-bo",
    table: "member_posts",
    title: "Bài nội bộ",
    singular: "bài nội bộ",
    roles: ADMIN_ROLES,
    titleField: "title",
    detailField: "kind",
    hasPublished: false,
    orderBy: { column: "published_at", ascending: false },
    fields: [
      { name: "title", label: "Tiêu đề", type: "text", required: true, max: 200 },
      {
        name: "kind",
        label: "Mục",
        type: "select",
        required: true,
        options: toOptions({ announcement: "Thông báo", schedule: "Lịch sinh hoạt", document: "Tài liệu", template: "Biểu mẫu" }),
      },
      { name: "body", label: "Nội dung", type: "textarea", max: 5000 },
      { name: "link_url", label: "Liên kết", type: "link" },
    ],
  },
]

export const findResource = (key: string) => ADMIN_RESOURCES.find((r) => r.key === key)
