"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Khu vực quản trị" className="flex flex-wrap gap-1 lg:flex-col">
      {items.map((item) => {
        const active = item.href === "/quan-tri" ? pathname === item.href : pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-ftc-sm border-l-2 px-4 text-base font-bold transition-colors duration-150 ease-out",
              active
                ? "border-ftc-accent bg-ftc-navy-soft text-ftc-ink"
                : "border-transparent text-ftc-muted hover:bg-ftc-navy-soft hover:text-ftc-ink",
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
