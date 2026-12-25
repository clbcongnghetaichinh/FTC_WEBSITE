# FTC Website - Câu lạc bộ Công nghệ Tài chính

Website chính thức của Câu lạc bộ Công nghệ Tài chính (FTC), Trường Đại học Kinh tế – Luật, ĐHQG-HCM.

## 🚀 Tính năng chính

- **Trang chủ**: giới thiệu câu lạc bộ cùng linh vật 3D Dung
- **Product Lab**: sản phẩm do thành viên xây dựng, form gửi ý tưởng
- **Doanh nghiệp**: vị trí thực tập và việc làm, đối tác, form đề xuất hợp tác
- **Hoạt động**, **Thành tích**, **Về FTC**, **Ứng tuyển**
- **Thành viên** (`/thanh-vien`): đăng nhập, thông báo nội bộ, tiến độ của nhóm sản phẩm
- **Quản trị** (`/quan-tri`): cập nhật nội dung, duyệt ý tưởng, duyệt tài khoản mà không cần sửa code

## 🛠️ Công nghệ sử dụng

| Công nghệ | Vai trò |
|-----------|---------|
| **Next.js 15** (App Router), **React 19**, **TypeScript** | Framework và giao diện |
| **Tailwind CSS 4** | Styling, responsive |
| **three.js**, **React Three Fiber** | Linh vật 3D |
| **Supabase** (PostgreSQL) | Tài khoản, phân quyền, nội dung |
| **pnpm 10** | Quản lý package |
| **Vercel** | Deploy |

## 📁 Cấu trúc dự án

```
├── app/                    # Các trang (Next.js App Router)
│   ├── product-lab/        # Product Lab và form gửi ý tưởng
│   ├── doanh-nghiep/       # Việc làm, đối tác, đề xuất hợp tác
│   ├── thanh-vien/         # Khu vực thành viên
│   └── quan-tri/           # Khu vực quản trị
├── components/
│   ├── site/               # Header, footer, card, form dùng chung
│   ├── mascot/             # Linh vật Dung
│   └── admin/              # Giao diện quản trị
├── lib/                    # Nội dung mặc định và phần đọc dữ liệu
├── supabase/migrations/    # Script tạo cơ sở dữ liệu
├── scripts/mascot/         # Script Blender dựng mô hình Dung
└── public/                 # Ảnh và file tĩnh
```

## 🚀 Cài đặt và chạy

Cần Node.js 22 hoặc 24 và pnpm 10.

```bash
git clone https://github.com/clbcongnghetaichinh/FTC_WEBSITE.git
cd FTC_WEBSITE
pnpm install
cp .env.example .env.local
pnpm dev
```

Mở [http://localhost:3000](http://localhost:3000). Khi chưa có Supabase, các trang công khai vẫn chạy với nội dung mặc định trong `lib/`. Chỉ đăng nhập, form và khu vực quản trị cần Supabase.

| Biến môi trường | Mô tả |
|-----------------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL của Supabase project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key của Supabase project |

## 🗄️ Cơ sở dữ liệu và khu vực quản trị

Các script dưới đây chạy được trên Supabase project mới, và cả trên project của website cũ. Dữ liệu trong các bảng cũ được giữ nguyên.

1. Trong Supabase, mở SQL Editor. Chạy `supabase/migrations/0001_member_accounts.sql`, sau đó chạy `supabase/migrations/0002_programs_and_admin.sql`.
2. Đặt hai biến môi trường ở trên trong `.env.local` và trên Vercel (Settings → Environment Variables), rồi deploy lại.
3. Trong Supabase → Authentication → URL Configuration, đặt địa chỉ website và cho phép `https://<dia-chi-website>/auth/callback`.
4. Đăng ký một tài khoản trên website, xác nhận email, rồi cấp quyền quản trị viên đầu tiên trong SQL Editor:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'ban@example.com');
   ```

5. Mở `/quan-tri`. Form gửi ý tưởng và form đề xuất hợp tác đang đóng cho đến khi quản trị viên mở trong mục **Cài đặt**.

Sau khi kết nối Supabase, hãy sửa hoạt động và thành tích trong `/quan-tri` thay vì trong `lib/activities.ts` và `lib/achievements.ts`.

| Vai trò | Quyền |
|---------|-------|
| `guest` | Vừa đăng ký, chờ duyệt |
| `member` | Xem nội dung nội bộ, gửi ý tưởng, cập nhật tiến độ nhóm mình |
| `lab_lead` | Thêm quyền quản lý ý tưởng và sản phẩm |
| `partner_lead` | Thêm quyền quản lý đối tác, việc làm và đề xuất hợp tác |
| `admin` | Toàn quyền, gồm cả phân quyền tài khoản |

## ✏️ Nội dung vẫn sửa trong code

| File | Nội dung |
|------|----------|
| `lib/club.ts` | Giới thiệu, các ban, tên thành viên theo nhiệm kỳ |
| `lib/recruitment.ts` | Mở hoặc đóng đợt tuyển, link form |
| `lib/product-lab.ts`, `lib/partnership.ts` | Quy trình Product Lab, nguyên tắc hợp tác |
| `lib/mascot.ts` | Lời thoại của Dung |
| `components/site/site-footer.tsx` | Email và mạng xã hội của câu lạc bộ |

## 🌐 Deployment

Vercel tự động deploy khi có commit mới trên `main`. Push lên một branch khác để có bản xem trước trước khi merge.

## 🤝 Đóng góp

Mọi đóng góp đều được chào đón! Hãy tạo issue hoặc pull request.

## 📄 License

MIT License
