import Image from "next/image"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { ButtonRow, GLASS, GLASS_HOVER, InfoCard, OutlineLink, PageHero, Section, SectionHeading } from "@/components/site/ui"
import { cn } from "@/lib/utils"
import { MemberTree } from "@/components/site/member-tree"
import { board, clubIntro, departments, terms } from "@/lib/club"

function PhotoSlot({ src, alt, label, className }: { src?: string; alt: string; label: string; className?: string }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-ftc-card border border-dashed border-ftc-border bg-ftc-navy-soft ${className ?? ""}`}>
      {src ? (
        <Image src={src} alt={alt} fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
      ) : (
        <span className="text-base text-ftc-muted">{label}</span>
      )}
    </div>
  )
}

export default function AboutPage() {
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
<main id="main" tabIndex={-1} className="focus:outline-none">
        <PageHero
          crumb="Về FTC"
          eyebrow="ve-ftc"
          title="Câu lạc bộ Công nghệ Tài chính"
          description="Cộng đồng sinh viên UEL cùng học và ứng dụng công nghệ vào tài chính."
        />

        <Section tone="white">
          <SectionHeading index={1} title="FTC là ai?" />
          <p className="max-w-prose text-lg leading-relaxed text-ftc-muted">{clubIntro.summary}</p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {clubIntro.pillars.map((p) => (
              <InfoCard key={p.title} tag={`// ${p.title.toLowerCase()}`} title={p.title} description={p.description} />
            ))}
          </div>
        </Section>

        <Section tone="ice">
          <SectionHeading index={2} title="Ban điều hành" />
          <div className="grid items-center gap-8 md:grid-cols-2">
            <PhotoSlot src={board.photo} alt="Ban điều hành FTC" label="Ảnh tập thể ban điều hành" className="aspect-video" />
            <div>
              <h3 className="text-xl font-bold text-ftc-ink">{board.title}</h3>
              <p className="mt-2 max-w-prose text-base text-ftc-muted">{board.description}</p>
            </div>
          </div>
        </Section>

        <Section tone="white">
          <SectionHeading index={3} title="Các ban" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d, i) => (
              <article key={d.id} className={cn(GLASS, GLASS_HOVER, "p-3")}>
                <PhotoSlot src={d.photo} alt={d.name} label="Ảnh tập thể" className="aspect-video" />
                <div className="px-2 pb-2 pt-4">
                  <p className="font-mono text-xs font-bold text-ftc-primary">module_{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="text-xl font-bold text-ftc-ink">{d.name}</h3>
                  <p className="mt-2 text-base text-ftc-muted">{d.description}</p>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section tone="ice" id="cay-gia-pha">
          <SectionHeading
            index={4}
            title="Cây gia phả thành viên"
            description="Chọn nhiệm kỳ để xem ban điều hành, các ban và thành viên."
          />
          <MemberTree terms={terms} departments={departments} />
        </Section>

        <Section tone="white">
          <SectionHeading index={5} title="Thành tích" description="Các cột mốc học thuật và hoạt động của FTC theo từng năm." />
          <ButtonRow>
            <OutlineLink href="/thanh-tich">Xem thành tích</OutlineLink>
          </ButtonRow>
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}
