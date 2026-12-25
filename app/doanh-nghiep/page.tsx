import type { Metadata } from "next"
import { Briefcase } from "lucide-react"
import { sendProposal } from "@/app/doanh-nghiep/actions"
import { ActionForm } from "@/components/admin/action-form"
import { Field } from "@/components/site/form"
import { INPUT } from "@/components/site/input-class"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { EmptyState, GLASS, InfoCard, OutlineLink, PageHero, Section, SectionHeading, TerminalCard } from "@/components/site/ui"
import { partnerOffers, partnerTerms } from "@/lib/partnership"
import { formatDay, JOB_KINDS, PROPOSAL_INTERESTS } from "@/lib/programs"
import { getJobs, getPartners, getSettings } from "@/lib/public-data"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Doanh nghiệp | FTC",
  description: "Cơ hội thực tập, việc làm và hợp tác giữa doanh nghiệp với sinh viên FTC.",
}
export const revalidate = 300

export default async function CompaniesPage() {
  const [partners, jobs, settings] = await Promise.all([getPartners(), getJobs(), getSettings()])

  return (
    <div className="ftc-site min-h-screen bg-ftc-navy text-ftc-ink">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <PageHero
          crumb="Doanh nghiệp"
          eyebrow="doanh-nghiep"
          title="Kết nối với doanh nghiệp"
          description="Cơ hội nghề nghiệp cho sinh viên, và cách doanh nghiệp đồng hành cùng FTC."
        />

        <Section tone="white" id="viec-lam">
          <SectionHeading index={1} title="Thực tập và việc làm" description="Chỉ gồm các vị trí đã được doanh nghiệp xác nhận." />
          {jobs.length ? (
            <ul className="grid gap-6 md:grid-cols-2">
              {jobs.map((j) => (
                <li key={j.id} className={cn(GLASS, "flex flex-col p-6")}>
                  <p className="font-mono text-xs font-bold text-ftc-primary">
                    {JOB_KINDS[j.kind]}
                    {j.location && <span className="text-ftc-muted"> · {j.location}</span>}
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-ftc-ink">{j.title}</h3>
                  {j.partners && <p className="mt-1 text-base text-ftc-ink">{j.partners.name}</p>}
                  {j.description && <p className="mt-3 whitespace-pre-line break-words text-base text-ftc-muted">{j.description}</p>}
                  <div className="mt-auto pt-6">
                    {j.deadline && <p className="mb-3 text-base text-ftc-muted">Hạn nộp: {formatDay(j.deadline)}</p>}
                    <OutlineLink href={j.apply_url}>Ứng tuyển vị trí này</OutlineLink>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<Briefcase className="h-8 w-8" />} message="Hiện chưa có vị trí nào đang mở. Vị trí mới sẽ được đăng tại đây." />
          )}
        </Section>

        {partners.length > 0 && (
          <Section tone="ice">
            <SectionHeading index={2} title="Đối tác" />
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {partners.map((p) => (
                <li key={p.id} className={cn(GLASS, "p-6")}>
                  {p.logo_url && (
                    // eslint-disable-next-line @next/next/no-img-element -- the address can be on any site
                    <img src={p.logo_url} alt="" className="mb-4 h-14 w-auto max-w-full rounded-ftc-sm bg-white object-contain p-2" />
                  )}
                  <h3 className="text-xl font-bold text-ftc-ink">{p.name}</h3>
                  {p.description && <p className="mt-2 text-base text-ftc-muted">{p.description}</p>}
                  {p.website_url && (
                    <a
                      href={p.website_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex min-h-11 items-center text-base font-bold text-ftc-primary underline-offset-4 hover:underline"
                    >
                      Website của {p.name}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section tone={partners.length ? "white" : "ice"}>
          <SectionHeading index={partners.length ? 3 : 2} title="Hợp tác cùng FTC" />
          <div className="grid gap-6 md:grid-cols-3">
            {partnerOffers.map((o) => (
              <InfoCard key={o.title} {...o} />
            ))}
          </div>
          <TerminalCard title="nguyen-tac-hop-tac.txt" className="mt-6">
            <ul className="space-y-2">
              {partnerTerms.map((t) => (
                <li key={t} className="flex gap-3 text-base text-ftc-muted">
                  <span aria-hidden className="font-mono text-ftc-primary">
                    &gt;
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </TerminalCard>
        </Section>

        <Section tone={partners.length ? "ice" : "white"} id="de-xuat">
          <SectionHeading
            index={partners.length ? 4 : 3}
            title="Đề xuất hợp tác"
            description={settings.proposals_open ? "Dành cho doanh nghiệp. Cho FTC biết bạn muốn cùng làm gì." : "Biểu mẫu dành cho doanh nghiệp sẽ mở tại đây."}
          />
          {settings.proposals_open && (
            <div className="max-w-2xl">
              <ActionForm action={sendProposal} submit="Gửi đề xuất" resetOnDone>
                <Field label="Doanh nghiệp">
                  <input type="text" name="company" required maxLength={160} autoComplete="organization" className={INPUT} />
                </Field>
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field label="Người liên hệ">
                    <input type="text" name="contact_name" required maxLength={120} autoComplete="name" className={INPUT} />
                  </Field>
                  <Field label="Email">
                    <input type="email" name="email" required maxLength={200} autoComplete="email" className={INPUT} />
                  </Field>
                </div>
                <Field label="Số điện thoại" optional>
                  <input type="tel" name="phone" maxLength={30} autoComplete="tel" className={INPUT} />
                </Field>
                <Field label="Nội dung hợp tác">
                  <select name="interest" required defaultValue="" className={INPUT}>
                    <option value="" disabled>
                      Chọn…
                    </option>
                    {Object.entries(PROPOSAL_INTERESTS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Lời nhắn">
                  <textarea name="message" required rows={5} minLength={10} maxLength={3000} className={INPUT} />
                </Field>
                <div className="hidden" aria-hidden>
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                </div>
                <label className="flex min-h-11 items-start gap-3 text-base text-ftc-ink">
                  <input type="checkbox" name="consent" required className="mt-0.5 h-6 w-6 shrink-0 accent-ftc-accent" />
                  Tôi đồng ý để FTC lưu thông tin trên và dùng để phản hồi đề xuất này.
                </label>
              </ActionForm>
            </div>
          )}
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}
