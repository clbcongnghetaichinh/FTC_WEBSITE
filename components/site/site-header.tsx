"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, UserRound, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { CONTAINER } from "@/components/site/ui"
import { siteNav } from "@/lib/site-nav"
import { tickerTopics } from "@/lib/ticker"


const NAV_LINK =
  "relative inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-ftc-sm px-3 text-sm font-bold text-ftc-muted xl:px-4 transition-colors duration-150 ease-out hover:bg-ftc-navy-soft hover:text-ftc-ink"
// Current page: bright text plus a cyan bar underneath (not color alone).
const NAV_ACTIVE =
  "text-ftc-ink after:absolute after:inset-x-3 xl:after:inset-x-4 after:bottom-1 after:h-0.5 after:rounded-full after:bg-ftc-accent"

/** Scrolling strip of the club's topics, like a market ticker. Pauses on hover; still when motion is reduced. */
function Ticker() {
  const items = [...tickerTopics, ...tickerTopics]
  return (
    <div className="ftc-ticker overflow-hidden border-t border-ftc-line bg-ftc-navy/60" aria-hidden>
      <div className="ftc-ticker-track flex w-max gap-8 py-1.5 font-mono text-xs text-ftc-sky">
        {items.map((t, i) => (
          <span key={i} className="flex items-center gap-1.5 whitespace-nowrap">
            {t}
            <span className="text-ftc-up">▲</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href))
  const memberActive = isActive("/thanh-vien") || isActive("/dang-nhap") || isActive("/quan-tri")

  return (
    <>
      {/* Hidden until a keyboard user tabs to it. */}
      <a
        href="#main"
        className="sr-only rounded-ftc-sm bg-ftc-accent px-4 py-3 font-bold text-ftc-navy shadow-ftc-overlay focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]"
      >
        Bỏ qua, đến nội dung chính
      </a>
      <header className="ftc-dark sticky top-0 z-50 border-b border-ftc-line bg-ftc-navy/85 text-ftc-ink backdrop-blur-md">
        <div className={cn(CONTAINER, "flex h-16 items-center justify-between gap-4")}>
          <Link href="/" className="flex min-h-11 items-center gap-3" aria-label="FTC – Trang chủ">
            <Image src="/ftc-logo.png" alt="" width={36} height={36} className="rounded-full bg-white ring-1 ring-ftc-accent/40" />
            <span className="font-mono text-sm font-bold tracking-wide text-ftc-ink">
              FTC<span className="text-ftc-accent">_</span>UEL
            </span>
          </Link>

          <nav className="hidden items-center lg:flex xl:gap-1" aria-label="Điều hướng chính">
            {siteNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(NAV_LINK, isActive(item.href) && NAV_ACTIVE)}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/thanh-vien"
              aria-current={memberActive ? "page" : undefined}
              className={cn(NAV_LINK, "hidden lg:inline-flex", memberActive && NAV_ACTIVE)}
            >
              <UserRound className="h-4 w-4" aria-hidden />
              Thành viên
            </Link>
            {/* The site's one main action. */}
            <Link
              href="/ung-tuyen"
              aria-current={isActive("/ung-tuyen") ? "page" : undefined}
              className="hidden min-h-11 items-center rounded-ftc-sm bg-ftc-accent px-5 text-sm font-bold text-ftc-navy transition-colors duration-150 ease-out hover:bg-ftc-accent-hover lg:inline-flex"
            >
              Ứng tuyển
            </Link>
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-ftc-sm text-ftc-ink hover:bg-ftc-navy-soft lg:hidden"
              aria-label={open ? "Đóng menu" : "Mở menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </div>

        {open && (
          <nav id="mobile-nav" className="border-t border-ftc-line px-4 pb-4 pt-2 lg:hidden" aria-label="Điều hướng di động">
            {siteNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(NAV_LINK, "flex text-base", isActive(item.href) && "bg-ftc-navy-soft text-ftc-ink")}
              >
                {item.name}
              </Link>
            ))}
            <Link
              href="/thanh-vien"
              onClick={() => setOpen(false)}
              className={cn(NAV_LINK, "flex text-base", memberActive && "bg-ftc-navy-soft text-ftc-ink")}
            >
              <UserRound className="h-4 w-4" aria-hidden />
              Thành viên
            </Link>
            <Link
              href="/ung-tuyen"
              onClick={() => setOpen(false)}
              className="mt-2 flex min-h-11 items-center justify-center rounded-ftc-sm bg-ftc-accent px-4 text-base font-bold text-ftc-navy"
            >
              Ứng tuyển
            </Link>
          </nav>
        )}
        <Ticker />
      </header>
    </>
  )
}
