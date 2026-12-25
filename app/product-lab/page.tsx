import type { Metadata } from "next"
import Link from "next/link"
import { FlaskConical } from "lucide-react"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { ButtonRow, EmptyState, GLASS, GLASS_HOVER, InfoCard, OutlineLink, PageHero, Section, SectionHeading, SolidLink, TerminalCard } from "@/components/site/ui"
import { labCycle, labPrinciples } from "@/lib/product-lab"
import { IDEA_CRITERIA, PRODUCT_STAGES } from "@/lib/programs"
import { getProducts, getSettings } from "@/lib/public-data"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Product Lab | FTC",
  description: "Nơi thành viên FTC biến ý tưởng FinTech thành sản phẩm có người sử dụng.",
}
export const revalidate = 300

export default async function ProductLabPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()])

  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <PageHero
          crumb="Product Lab"
          eyebrow="product-lab"
          title="Từ ý tưởng đến sản phẩm"
          description="Thành viên FTC tự đề xuất, tự dẫn dắt và thử nghiệm sản phẩm FinTech với người dùng thật."
        />

        <Section tone="white">
          <SectionHeading index={1} title="Sản phẩm" />
          {products.length ? (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <li key={p.id}>
                  <Link href={`/product-lab/${p.slug}`} className={cn(GLASS, GLASS_HOVER, "block h-full p-6")}>
                    <p className="font-mono text-xs font-bold text-ftc-primary">
                      {PRODUCT_STAGES[p.stage]}
                      {p.cycle && <span className="text-ftc-muted"> · {p.cycle}</span>}
                    </p>
                    <h3 className="mt-2 text-xl font-bold text-ftc-ink">{p.name}</h3>
                    <p className="mt-2 text-base text-ftc-muted">{p.tagline}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<FlaskConical className="h-8 w-8" />} message="Chưa có sản phẩm nào được công bố. Sản phẩm của các nhóm sẽ xuất hiện tại đây." />
          )}
        </Section>

        <Section tone="ice">
          <SectionHeading index={2} title="Chu kỳ tám tuần" />
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {labCycle.map((s) => (
              <li key={s.title} className={cn(GLASS, "border-t-2 border-t-ftc-accent p-5")}>
                <p className="font-mono text-sm font-bold text-ftc-primary">{s.weeks}</p>
                <h3 className="mt-2 text-lg font-bold text-ftc-ink">{s.title}</h3>
                <p className="mt-2 text-base text-ftc-muted">{s.description}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section tone="white">
          <SectionHeading index={3} title="Cách làm việc" />
          <div className="grid gap-6 md:grid-cols-3">
            {labPrinciples.map((p) => (
              <InfoCard key={p.title} {...p} />
            ))}
          </div>
        </Section>

        <Section tone="ice" id="gui-y-tuong">
          <div className="grid items-start gap-8 lg:grid-cols-2">
            <div>
              <SectionHeading
                index={4}
                title="Gửi ý tưởng"
                description="Viết một trang về người dùng, vấn đề, giải pháp và phép thử nhỏ nhất. Mọi ý tưởng đều được xem và phản hồi."
              />
              {settings.ideas_open ? (
                <ButtonRow>
                  <SolidLink href="/product-lab/gui-y-tuong">Gửi ý tưởng</SolidLink>
                </ButtonRow>
              ) : (
                <>
                  <p className="mb-6 text-base text-ftc-warning">Hiện chưa mở nhận ý tưởng.</p>
                  <ButtonRow>
                    <OutlineLink href="/ung-tuyen">Tham gia FTC</OutlineLink>
                  </ButtonRow>
                </>
              )}
            </div>
            <TerminalCard title="tieu-chi-cham.txt">
              <dl className="space-y-3">
                {IDEA_CRITERIA.map((c) => (
                  <div key={c.key} className="flex items-baseline justify-between gap-4 border-b border-ftc-line pb-3 last:border-0 last:pb-0">
                    <dt className="text-base text-ftc-ink">{c.label}</dt>
                    <dd className="font-mono text-base font-bold tabular-nums text-ftc-primary">{c.max} điểm</dd>
                  </div>
                ))}
              </dl>
            </TerminalCard>
          </div>
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}
