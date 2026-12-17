import type { Metadata } from "next";
import Link from "next/link";
import { VisitStatusBadge } from "@/components/status-badges";
import { ButtonLink } from "@/components/ui/button";
import { getMyVisits } from "@/lib/data/account";
import { formatTimeRange } from "@/lib/format";
import { ACTIVE_VISIT_STATUSES, type VisitRequest } from "@/lib/visits/types";

export const metadata: Metadata = { title: "My visits" };

export default async function MyVisitsPage({ searchParams }: PageProps<"/account/visits">) {
  const [visits, { notice }] = await Promise.all([getMyVisits(), searchParams]);
  const active = visits.filter((v) => ACTIVE_VISIT_STATUSES.includes(v.status));
  const past = visits.filter((v) => !ACTIVE_VISIT_STATUSES.includes(v.status));

  return (
    <div className="space-y-10">
      {notice === "no-developer-access" && (
        <p role="status" className="rounded-lg border border-info/30 bg-info-soft px-4 py-3 text-sm">
          This account doesn&apos;t have developer access, so you&apos;ve been taken to your customer account.
        </p>
      )}
      <p className="rounded-lg border border-dashed border-warning/60 bg-warning-soft px-4 py-2 text-sm">
        The visits below are <strong>sample data</strong>, not your requests. Your own visit requests appear here
        once visit booking is connected.
      </p>
      {visits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong p-8 text-center">
          <h2 className="font-display text-2xl font-semibold">No visit requests yet</h2>
          <p className="mt-2 text-ink-muted">Open a project and choose “Request a site visit”.</p>
          <ButtonLink href="/projects" className="mt-4">Browse projects</ButtonLink>
        </div>
      ) : (
        <>
          <VisitList heading="Active requests" visits={active} empty="You have no active visit requests." />
          <VisitList heading="Past requests" visits={past} empty="No past requests." />
        </>
      )}
    </div>
  );
}

function VisitList({ heading, visits, empty }: { heading: string; visits: VisitRequest[]; empty: string }) {
  const id = heading.toLowerCase().replace(/\s+/g, "-");
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="font-display text-2xl font-semibold">{heading}</h2>
      {visits.length === 0 ? (
        <p className="mt-3 text-ink-muted">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {visits.map((v) => (
            <li key={v.id} className="relative rounded-xl border border-line bg-surface p-4 hover:shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">
                    <Link href={`/account/visits/${v.id}`} className="after:absolute after:inset-0 after:content-['']">
                      {v.projectName}
                    </Link>
                  </h3>
                  <p className="text-sm text-ink-muted">Ref. {v.reference}</p>
                </div>
                <VisitStatusBadge status={v.status} />
              </div>
              <p className="mt-3 text-sm">
                {v.appointment ? (
                  <><span className="font-medium">Appointment:</span> {formatTimeRange(v.appointment)}</>
                ) : (
                  <><span className="font-medium">Preferred:</span> {formatTimeRange(v.preferred)} <span className="text-ink-muted">(not yet confirmed)</span></>
                )}
              </p>
              {v.status === "reschedule_proposed" && (
                <p className="mt-1 text-sm font-medium text-warning">A new time has been proposed — please respond.</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
