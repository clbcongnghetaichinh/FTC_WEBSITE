import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { ButtonRow, InfoCard, OutlineLink, PageHero, Section, SectionHeading, SolidLink, TerminalCard } from "@/components/site/ui"
import { departments } from "@/lib/club"
import { joinBenefits, recruitment } from "@/lib/recruitment"

function ClosedRound() {
  return (
    <>
      <PageHero
        crumb="Ứng tuyển"
        eyebrow="ung-tuyen"
        title="Hiện chưa mở tuyển"
        description="Thông tin đợt tuyển tiếp theo sẽ được cập nhật tại đây."
      />
      <Section tone="white">
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <TerminalCard title="ftc apply --status">
            <p className="font-mono text-sm text-ftc-muted">$ ftc apply --status</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-ftc-warning/50 bg-ftc-warning-bg px-3 py-1 font-mono text-sm font-bold text-ftc-warning">
              <span className="h-2 w-2 rounded-full bg-ftc-warning" aria-hidden />
              STATUS: CLOSED
            </p>
            <p className="mt-4 text-base text-ftc-muted">
              Đợt tuyển tiếp theo sẽ được thông báo tại đây và trên fanpage FTC.
            </p>
          </TerminalCard>
          <div>
            <SectionHeading index={1} title="Tìm hiểu FTC trong thời gian chờ" />
            <ButtonRow>
              <OutlineLink href="/hoat-dong">Khám phá hoạt động</OutlineLink>
              <OutlineLink href="/ve-ftc">Về FTC</OutlineLink>
            </ButtonRow>
          </div>
        </div>
      </Section>
    </>
  )
}

function OpenRound() {
  const { roundName, deadline, formUrl, steps } = recruitment
  return (
    <>
      <PageHero
        crumb="Ứng tuyển"
        eyebrow="ung-tuyen"
        title={roundName || "FTC đang mở tuyển"}
        description={
          deadline
            ? `Hạn nộp đơn: ${deadline}.`
            : "Tìm hiểu các vị trí, quy trình tuyển và biểu mẫu đăng ký."
        }
      />

      <Section tone="white">
        <SectionHeading index={1} title="Vì sao tham gia FTC?" />
        <div className="grid gap-6 md:grid-cols-3">
          {joinBenefits.map((b) => (
            <InfoCard key={b.title} tag="// benefit" {...b} />
          ))}
        </div>
      </Section>

      <Section tone="ice">
        <SectionHeading index={2} title="Các ban đang tuyển" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d, i) => (
            <InfoCard key={d.id} tag={`module_${String(i + 1).padStart(2, "0")}`} title={d.name} description={d.description} />
          ))}
        </div>
      </Section>

      <Section tone="white">
        <SectionHeading index={3} title="Quy trình tuyển" />
        <TerminalCard title="quy-trinh-tuyen.sh" className="max-w-3xl">
          <ol className="space-y-5">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="font-mono text-sm font-bold tabular-nums text-ftc-primary">[{String(i + 1).padStart(2, "0")}]</span>
                <div>
                  <h3 className="text-xl font-bold text-ftc-ink">{s.title}</h3>
                  <p className="mt-1 text-base text-ftc-muted">{s.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </TerminalCard>
      </Section>

      <Section tone="ice" id="dang-ky">
        <SectionHeading
          index={4}
          title="Đăng ký"
          description={
            formUrl
              ? "Biểu mẫu đăng ký mở trong một thẻ mới."
              : "Biểu mẫu đăng ký sẽ được cập nhật tại đây."
          }
        />
        {formUrl && <SolidLink href={formUrl}>Mở biểu mẫu đăng ký</SolidLink>}
      </Section>
    </>
  )
}

export default function ApplyPage() {
  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">{recruitment.open ? <OpenRound /> : <ClosedRound />}</main>
      <SiteFooter />
    </div>
  )
}
