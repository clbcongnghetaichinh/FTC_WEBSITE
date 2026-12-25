import Image from "next/image"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { CONTAINER } from "@/components/site/ui"
import { siteNav } from "@/lib/site-nav"

// The club's public contact links, the same ones the previous site showed.
const CONTACT = [
  { label: "clbcongnghetaichinh@st.uel.edu.vn", href: "mailto:clbcongnghetaichinh@st.uel.edu.vn" },
  { label: "Facebook FTC", href: "https://www.facebook.com/clbfintechuel" },
  { label: "Instagram FTC", href: "https://www.instagram.com/ftcers/" },
  { label: "LinkedIn FTC", href: "https://www.linkedin.com/company/ftc-financial-technology-club/" },
]

const LINK = "inline-flex min-h-11 items-center text-base text-ftc-muted underline-offset-4 hover:text-ftc-primary hover:underline"

export function SiteFooter() {
  return (
    <footer className="ftc-dark border-t border-ftc-line bg-ftc-navy text-ftc-ink">
      <div className={cn(CONTAINER, "grid gap-8 py-12 md:grid-cols-3")}>
        <div>
          <Image src="/ftc-logo.png" alt="" width={32} height={32} className="mb-4 rounded-full bg-white" />
          <p className="font-mono text-sm font-bold text-ftc-primary">&gt; FTC_UEL</p>
          <p className="mt-2 font-bold text-ftc-ink">Câu lạc bộ Công nghệ Tài chính</p>
          <p className="mt-1 text-sm text-ftc-muted">Khoa Tài chính – Ngân hàng, Trường Đại học Kinh tế – Luật, ĐHQG-HCM</p>
        </div>
        <nav aria-label="Liên kết chân trang">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.05em] text-ftc-muted">Khám phá</p>
          <ul className="mt-2">
            {[...siteNav, { name: "Thành tích", href: "/thanh-tich" }, { name: "Ứng tuyển", href: "/ung-tuyen" }].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={LINK}>
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.05em] text-ftc-muted">Liên hệ FTC</p>
          <ul className="mt-2">
            {CONTACT.map((c) => (
              <li key={c.href}>
                <a
                  href={c.href}
                  {...(c.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                  className={cn(LINK, "break-all")}
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
