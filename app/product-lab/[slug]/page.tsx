import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { ButtonRow, OutlineLink, PageHero, Section, SectionHeading, SolidLink } from "@/components/site/ui"
import { PRODUCT_STAGES } from "@/lib/programs"
import { getProduct } from "@/lib/public-data"

export const revalidate = 300
// Product pages are built on the first visit, then cached.
export const generateStaticParams = () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug)
  return product ? { title: `${product.name} | FTC Product Lab`, description: product.tagline } : {}
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug)
  if (!product) notFound()

  const parts = [
    { title: "Vấn đề", body: product.problem },
    { title: "Giải pháp", body: product.description },
    { title: "Bài học rút ra", body: product.lesson },
  ].filter((p) => p.body)

  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <PageHero
          crumb={product.name}
          parent={{ name: "Product Lab", href: "/product-lab" }}
          eyebrow={[PRODUCT_STAGES[product.stage], product.cycle].filter(Boolean).join(" · ")}
          title={product.name}
          description={product.tagline}
        />
        <Section tone="white">
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div className="space-y-10">
              {parts.map((p) => (
                <div key={p.title}>
                  <h2 className="text-2xl font-bold text-ftc-ink">{p.title}</h2>
                  <p className="mt-3 max-w-prose whitespace-pre-line break-words text-lg leading-relaxed text-ftc-muted">{p.body}</p>
                </div>
              ))}
              {!parts.length && <SectionHeading title="Đang thực hiện" description="Nhóm sẽ cập nhật thêm thông tin về sản phẩm này." />}
              <ButtonRow>
                {product.demo_url && <SolidLink href={product.demo_url}>Dùng thử</SolidLink>}
                <OutlineLink href="/product-lab">Xem các sản phẩm khác</OutlineLink>
              </ButtonRow>
            </div>
            {product.image_url && (
              // eslint-disable-next-line @next/next/no-img-element -- the address can be on any site
              <img src={product.image_url} alt={`Hình ảnh sản phẩm ${product.name}`} className="w-full rounded-ftc-card border border-ftc-line" />
            )}
          </div>
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}
