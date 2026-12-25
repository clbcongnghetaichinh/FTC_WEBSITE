import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { PageHero, Section, SectionHeading } from "@/components/site/ui"
import { AchievementTimeline } from "@/components/site/achievement-timeline"
import { StatTile } from "@/components/site/stat-tile"
import { achievementStats } from "@/lib/achievements"
import { getAchievements } from "@/lib/public-data"

export const revalidate = 300

export default async function AchievementsPage() {
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
<main id="main" tabIndex={-1} className="focus:outline-none">
        <PageHero
          crumb="Thành tích"
          parent={{ name: "Về FTC", href: "/ve-ftc" }}
          eyebrow="thanh-tich"
          title="Cột mốc của FTC"
          description="Các cột mốc học thuật và hoạt động nổi bật của FTC theo từng năm."
        />

        <section className="border-t border-ftc-line bg-ftc-navy">
          <dl className="mx-auto grid max-w-[1440px] grid-cols-2 gap-4 px-4 py-10 lg:grid-cols-4 md:px-8 xl:px-20">
            {achievementStats.map((s) => (
              <StatTile key={s.label} value={s.value} label={s.label} />
            ))}
          </dl>
        </section>

        <Section tone="mist" id="dong-thoi-gian">
          <SectionHeading index={1} title="Dòng thời gian" description="Chọn một điểm trên biểu đồ để xem cột mốc." />
          <AchievementTimeline achievements={await getAchievements()} />
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}
