import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import {
  ActivityCard,
  ButtonRow,
  Container,
  Eyebrow,
  GLASS,
  GLASS_HOVER,
  InfoCard,
  OutlineLink,
  Section,
  SectionHeading,
  SolidLink,
} from "@/components/site/ui"
import { MarketChart } from "@/components/site/market-chart"
import { StatTile } from "@/components/site/stat-tile"
import { achievementStats } from "@/lib/achievements"
import { getAchievements, getActivities } from "@/lib/public-data"
import { departments } from "@/lib/club"
import { DungSpot } from "@/components/mascot/dung-spot"
import { DungStage } from "@/components/mascot/dung-stage"
import { cn } from "@/lib/utils"

export const revalidate = 300

// The three most visitor-relevant numbers; the full set is on the Thành tích page.
const heroStats = achievementStats.slice(0, 3)
const PILLARS = [
  {
    href: "/product-lab",
    tag: "// sáng tạo sản phẩm",
    title: "Product Lab",
    description: "Thành viên tự đề xuất ý tưởng, lập nhóm nhỏ và thử nghiệm với người dùng thật theo chu kỳ tám tuần.",
    action: "Vào Product Lab",
  },
  {
    href: "/doanh-nghiep",
    tag: "// kết nối doanh nghiệp",
    title: "Doanh nghiệp",
    description: "Doanh nghiệp mang đến bài toán thực tế, chuyên gia, cơ hội thực tập và việc làm cho sinh viên.",
    action: "Xem cơ hội hợp tác",
  },
]
const attacker = achievementStats.find((s) => s.label.includes("ATTACKER"))

export default async function HomePage() {
  const [activities, achievements] = await Promise.all([getActivities(), getAchievements()])
  const featuredActivities = activities.filter((a) => a.featured).slice(0, 3)
  // The latest three, oldest first, so the row still reads as a time axis.
  const milestones = [...achievements].sort((a, b) => b.year - a.year).slice(0, 3).reverse()
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />

      <main id="main" tabIndex={-1} className="focus:outline-none">
        {/* Hero: trading-terminal stage with Dung */}
        <section className="ftc-dark ftc-grid relative overflow-hidden bg-ftc-navy">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 top-10 h-[640px] w-[640px] rounded-full bg-[radial-gradient(circle,rgb(34_211_238/0.16),transparent_65%)]"
          />
          <Container className="relative grid items-center gap-6 py-12 md:grid-cols-2 lg:py-20">
            <div className="order-2 md:order-1">
              <Eyebrow>
                &gt; ftc.init() <span className="text-ftc-muted">· Câu lạc bộ Công nghệ Tài chính UEL</span>
              </Eyebrow>
              <h1 className="mt-4 text-5xl font-bold leading-[1.1] text-ftc-ink lg:text-6xl">
                Sáng tạo <span className="text-ftc-accent">sản phẩm</span>, kết nối{" "}
                <span className="text-ftc-accent">doanh nghiệp</span>
              </h1>
              <p className="mt-6 max-w-prose text-lg text-ftc-muted">
                Nơi sinh viên UEL biến ý tưởng FinTech thành sản phẩm và làm việc cùng doanh nghiệp.
              </p>
              <ButtonRow className="mt-8">
                <OutlineLink href="#hai-tru-cot">Xem FTC đang xây gì</OutlineLink>
              </ButtonRow>
              <dl className="mt-10 grid grid-cols-3 gap-3">
                {heroStats.map((s) => (
                  <StatTile key={s.label} value={s.value} label={s.label} />
                ))}
              </dl>
            </div>
            <div className="relative order-1 md:order-2">
              <MarketChart className="absolute inset-x-0 bottom-[8%] h-[70%] w-full opacity-80" />
              <DungSpot id="hero" pose="wave" face={-1} fallback className="relative h-[300px] md:h-[540px]" />
              {attacker && (
                <div
                  className={cn(
                    GLASS,
                    "absolute right-0 top-4 hidden px-4 py-3 md:block",
                  )}
                >
                  <p className="font-mono text-xs font-bold text-ftc-primary">ATTACKER</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-ftc-ink">{attacker.value}</p>
                  <p className="text-sm text-ftc-muted">thí sinh sau 3 mùa</p>
                </div>
              )}
            </div>
          </Container>
        </section>

        <Section tone="ice" id="hai-tru-cot">
          <SectionHeading
            index={1}
            title="Hai trụ cột của FTC"
            description="Doanh nghiệp đưa bài toán, thành viên thử giải pháp, rồi cùng nhận phản hồi."
          />
          <div className="grid gap-6 md:grid-cols-2">
            {PILLARS.map((p) => (
              <article key={p.href} className={cn(GLASS, GLASS_HOVER, "flex flex-col p-6 lg:p-8")}>
                <p className="font-mono text-xs font-bold text-ftc-primary">{p.tag}</p>
                <h3 className="mt-2 text-2xl font-bold text-ftc-ink">{p.title}</h3>
                <p className="mb-6 mt-3 max-w-prose text-base text-ftc-muted">{p.description}</p>
                <div className="mt-auto">
                  <OutlineLink href={p.href}>{p.action}</OutlineLink>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section tone="white">
          <div className="flex items-center justify-between gap-8">
            <div>
              <SectionHeading
                index={2}
                title="Về FTC"
                description="Cộng đồng sinh viên UEL cùng học và ứng dụng công nghệ vào tài chính, từ năm 2020."
              />
              <ButtonRow>
                <OutlineLink href="/ve-ftc">Tìm hiểu về FTC</OutlineLink>
              </ButtonRow>
            </div>
            <DungSpot id="about" pose="present" face={-1} className="hidden h-[300px] w-[260px] shrink-0 md:block" />
          </div>
        </Section>

        <Section tone="ice">
          <SectionHeading index={3} title="Hoạt động nổi bật" />
          <div className="grid items-start gap-6 md:grid-cols-3">
            {featuredActivities.map((a) => (
              <ActivityCard key={a.id} activity={a} />
            ))}
          </div>
          <div className="mt-8 flex items-end gap-2">
            <ButtonRow className="w-full sm:w-auto">
              <OutlineLink href="/hoat-dong">Xem mọi hoạt động</OutlineLink>
            </ButtonRow>
            <DungSpot id="activities" pose="point" face={-1} className="hidden h-[240px] w-[220px] md:block" />
          </div>
        </Section>

        <Section tone="white">
          <SectionHeading index={4} title="Thành tích" description="Các cột mốc của FTC theo dòng thời gian." />
          {/* Milestones on a time axis */}
          <ol className="relative grid gap-6 md:grid-cols-[repeat(auto-fit,minmax(0,1fr))] md:gap-8 md:pt-8">
            <span aria-hidden className="absolute inset-x-0 top-[13px] hidden h-px bg-gradient-to-r from-ftc-line via-ftc-accent/60 to-ftc-accent md:block" />
            {milestones.map((m) => (
              <li key={m.id} className="relative">
                <span
                  aria-hidden
                  className="absolute -top-8 left-0 hidden h-3 w-3 -translate-y-px rounded-full bg-ftc-accent shadow-[0_0_0_5px_rgb(34_211_238/0.15)] md:block"
                />
                <div className={cn(GLASS, GLASS_HOVER, "p-6")}>
                  <p className="font-mono text-xl font-bold tabular-nums text-ftc-primary">{m.date ?? m.year}</p>
                  <h3 className="mt-2 text-xl font-bold text-ftc-ink">{m.title}</h3>
                  <p className="mt-2 font-mono text-sm text-ftc-muted">{m.category}</p>
                </div>
              </li>
            ))}
          </ol>
          <ButtonRow className="mt-8">
            <OutlineLink href="/thanh-tich#dong-thoi-gian">Xem dòng thời gian</OutlineLink>
          </ButtonRow>
        </Section>

        <Section tone="ice">
          <SectionHeading
            index={5}
            title="Các ban"
            description={`${departments.length} ban, mỗi ban là một "module" vận hành câu lạc bộ.`}
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d, i) => (
              <InfoCard key={d.id} tag={`module_${String(i + 1).padStart(2, "0")}`} title={d.name} description={d.description} />
            ))}
          </div>
          <ButtonRow className="mt-8">
            <OutlineLink href="/ve-ftc#cay-gia-pha">Xem cơ cấu CLB</OutlineLink>
          </ButtonRow>
        </Section>

        <Section tone="white">
          <div className="flex items-center justify-between gap-8">
            <div>
              <SectionHeading
                index={6}
                title="Ứng tuyển vào FTC"
                description="Tìm hiểu các vị trí, quy trình tuyển và biểu mẫu đăng ký."
              />
              <ButtonRow>
                <SolidLink href="/ung-tuyen">Xem thông tin ứng tuyển</SolidLink>
              </ButtonRow>
            </div>
            <DungSpot id="join" pose="cheer" face={-1} className="hidden h-[300px] w-[260px] shrink-0 md:block" />
          </div>
        </Section>
      </main>

      <SiteFooter />
      <DungStage />
    </div>
  )
}
