import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { Activity } from "@/lib/activities"

/** Page width and side margins: 16px on phones, 32px on tablets, 80px on wide screens. */
export const CONTAINER = "mx-auto w-full max-w-[1440px] px-4 md:px-8 xl:px-20"

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn(CONTAINER, className)}>{children}</div>
}

/** "Workshop & Talkshow" -> "#workshop-talkshow": categories shown as code-style tags. */
export function toTag(label: string) {
  return (
    "#" +
    label
      .toLowerCase()
      .replace(/&/g, " ")
      .trim()
      .replace(/\s+/g, "-")
  )
}

export function Section({ tone, id, children }: { tone: "white" | "mist" | "ice"; id?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-28 border-t border-ftc-line py-12 lg:py-20",
        tone === "white" ? "bg-ftc-navy" : "bg-ftc-mist",
      )}
    >
      <Container>{children}</Container>
    </section>
  )
}

/** Mono label like "01 / VỀ FTC" that numbers the sections of a page. */
export function SectionCode({ index, label }: { index: number; label: string }) {
  return (
    <p className="font-mono text-xs font-bold uppercase tracking-[0.05em] text-ftc-primary">
      <span className="text-ftc-muted">{String(index).padStart(2, "0")} /</span> {label}
    </p>
  )
}

export function SectionHeading({ index, title, description }: { index?: number; title: string; description?: string }) {
  return (
    <div className="mb-8">
      {index !== undefined && (
        <div className="mb-3">
          <SectionCode index={index} label={title} />
        </div>
      )}
      <h2 className="text-3xl font-bold leading-tight text-ftc-ink lg:text-4xl">{title}</h2>
      {description && <p className="mt-3 max-w-prose text-base text-ftc-muted">{description}</p>}
    </div>
  )
}

/** Small bold mono label above a title, e.g. "> hoạt động". */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-mono text-xs font-bold uppercase tracking-[0.05em] text-ftc-primary", className)}>{children}</p>
}

/** "Trang chủ > Page" trail so visitors always know where they are. */
export type Crumb = { name: string; href: string }

export function Breadcrumb({ current, parent }: { current: string; parent?: Crumb }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-2 font-mono text-sm text-ftc-muted">
        <li>
          <Link href="/" className="underline-offset-4 hover:text-ftc-primary hover:underline">
            Trang chủ
          </Link>
        </li>
        <li aria-hidden>&gt;</li>
        {parent && (
          <>
            <li>
              <Link href={parent.href} className="underline-offset-4 hover:text-ftc-primary hover:underline">
                {parent.name}
              </Link>
            </li>
            <li aria-hidden>&gt;</li>
          </>
        )}
        <li aria-current="page" className="font-bold text-ftc-ink">
          {current}
        </li>
      </ol>
    </nav>
  )
}

/** Small rising line drawn behind page headers: decoration only, not real data. */
function HeaderSparkline() {
  return (
    <svg
      viewBox="0 0 320 120"
      aria-hidden
      className="pointer-events-none absolute bottom-0 right-0 hidden h-40 w-[420px] opacity-60 md:block"
      preserveAspectRatio="none"
    >
      <polyline
        className="ftc-draw"
        points="0,104 32,96 58,100 84,82 112,88 140,64 168,70 196,48 226,54 256,30 288,34 320,14"
        fill="none"
        stroke="var(--color-ftc-accent)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

/** Page header for inner pages: breadcrumb, prompt-style eyebrow, large title, one-line intro. */
export function PageHero({
  crumb,
  parent,
  eyebrow,
  title,
  description,
}: {
  crumb: string
  parent?: Crumb
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <section className="ftc-grid relative overflow-hidden bg-ftc-ice">
      <HeaderSparkline />
      <Container className="relative py-12 lg:py-20">
        <Breadcrumb current={crumb} parent={parent} />
        <Eyebrow>
          &gt; {eyebrow}
          <span className="ftc-cursor" aria-hidden>
            _
          </span>
        </Eyebrow>
        <h1 className="mt-3 text-4xl font-bold leading-tight text-ftc-ink lg:text-5xl">{title}</h1>
        <p className="mt-4 max-w-prose text-lg text-ftc-muted">{description}</p>
      </Container>
    </section>
  )
}

// Buttons: at least 44px tall, full width on phones, side by side from 640px up.
const BUTTON =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-ftc-sm px-6 py-2 text-base font-bold transition-colors duration-150 ease-out sm:w-auto"

/** The one main action on a screen: solid cyan. */
export function SolidLink({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http")
  return (
    <Link
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className={cn(BUTTON, "bg-ftc-accent text-ftc-navy hover:bg-ftc-accent-hover")}
    >
      {children}
    </Link>
  )
}

/** Secondary action: outline. */
export function OutlineLink({ href, children }: { href: string; children: ReactNode; dark?: boolean }) {
  const external = href.startsWith("http")
  return (
    <Link
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className={cn(BUTTON, "border border-ftc-border text-ftc-ink hover:border-ftc-primary hover:text-ftc-primary")}
    >
      {children}
    </Link>
  )
}

/** A row of buttons: stacked full width on phones, in a row from 640px up, most important first. */
export function ButtonRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-3 sm:flex-row sm:flex-wrap", className)}>{children}</div>
}

/** Same look as OutlineLink, for actions that aren't links. */
export function OutlineButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(BUTTON, "border border-ftc-border text-ftc-ink hover:border-ftc-primary hover:text-ftc-primary")}
    >
      {children}
    </button>
  )
}

/** Glass panel used for cards: lighter than the page, thin edge, cyan edge on hover. */
export const GLASS =
  "rounded-ftc-card border border-ftc-line bg-ftc-surface/80 backdrop-blur-sm transition-[border-color,box-shadow,transform] duration-200 ease-out"
export const GLASS_HOVER = "hover:-translate-y-0.5 hover:border-ftc-accent/50 hover:shadow-ftc-glow"

export function InfoCard({ title, description, tag }: { title: string; description: string; tag?: string }) {
  return (
    <div className={cn(GLASS, GLASS_HOVER, "p-6")}>
      {tag && <p className="mb-2 font-mono text-xs font-bold text-ftc-primary">{tag}</p>}
      <h3 className="text-xl font-bold text-ftc-ink">{title}</h3>
      <p className="mt-2 text-base text-ftc-muted">{description}</p>
    </div>
  )
}

/** Terminal-style window: a title bar with three dots, then content. */
export function TerminalCard({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn(GLASS, "overflow-hidden", className)}>
      <div className="flex items-center gap-2 border-b border-ftc-line bg-ftc-navy/60 px-4 py-2">
        <span className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-ftc-down/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-ftc-warning/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-ftc-up/70" />
        </span>
        <span className="font-mono text-xs text-ftc-muted">{title}</span>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

/** Shown when a list is empty: an icon, what happened, and the next step. */
export function EmptyState({ icon, message, action }: { icon: ReactNode; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-ftc-card border border-dashed border-ftc-border bg-ftc-surface/60 p-8 text-center">
      <span className="text-ftc-primary" aria-hidden>
        {icon}
      </span>
      <p className="mt-3 max-w-prose text-base text-ftc-muted">{message}</p>
      {action && <div className="mt-4 w-full sm:w-auto">{action}</div>}
    </div>
  )
}

export function ActivityCard({ activity }: { activity: Activity }) {
  const portrait = activity.poster === "portrait"
  return (
    <article className={cn(GLASS, GLASS_HOVER, "group flex flex-col overflow-hidden p-3")}>
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-ftc-sm bg-ftc-mist",
          portrait ? "aspect-[4/3] p-4" : "aspect-video",
        )}
      >
        <div className={cn("relative h-full overflow-hidden rounded-ftc-sm", portrait ? "aspect-[4/5]" : "w-full")}>
          <Image
            src={activity.image}
            alt={activity.title}
            fill
            className="object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
            sizes="(min-width: 768px) 33vw, 100vw"
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <p className="font-mono text-xs font-bold text-ftc-primary">{toTag(activity.category)}</p>
        <h3 className="mt-1 text-xl font-bold leading-snug text-ftc-ink">{activity.title}</h3>
        <p className="mt-2 text-base text-ftc-muted">{activity.description}</p>
        {activity.registerHref && (
          <div className="mt-4">
            <OutlineLink href={activity.registerHref}>Đăng ký</OutlineLink>
          </div>
        )}
      </div>
    </article>
  )
}
