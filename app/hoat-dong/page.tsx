import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { PageHero } from "@/components/site/ui"
import { ActivityBrowser } from "@/components/site/activity-browser"
import { getActivities } from "@/lib/public-data"

export const revalidate = 300

export default async function ActivitiesPage() {
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
<main id="main" tabIndex={-1} className="focus:outline-none">
        <PageHero
          crumb="Hoạt động"
          eyebrow="hoat-dong"
          title="FTC đang làm gì?"
          description="Xem các chương trình học thuật, cuộc thi, hoạt động nghiên cứu và sinh hoạt của CLB."
        />
        <section className="border-t border-ftc-line bg-ftc-navy py-12 lg:py-20">
          <div className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-20">
            <ActivityBrowser activities={await getActivities()} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
