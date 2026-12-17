import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatTile } from "@/components/dashboard/stat-tile";
import { VisitStatusBadge } from "@/components/status-badges";
import { getOverviewCounts, getRecentRequests, getUpcomingAppointments } from "@/lib/data/dashboard";
import { formatDateTime, formatTimeRange } from "@/lib/format";
import type { VisitRequest } from "@/lib/visits/types";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const [counts, upcoming, recent] = await Promise.all([
    getOverviewCounts(),
    getUpcomingAppointments(),
    getRecentRequests(),
  ]);

  return (
    <>
      <PageHeader
        title="Overview"
        description="Counts are calculated from the records below (sample data in this prototype)."
      />

      <section aria-labelledby="counts-heading">
        <h2 id="counts-heading" className="sr-only">Key counts</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatTile label="Pending requests" value={counts.pendingRequests} href="/dashboard/visits?status=requested" hint="Waiting for the team to respond" />
          <StatTile label="Upcoming confirmed visits" value={counts.upcomingConfirmed} href="/dashboard/visits?status=confirmed" hint="Includes appointments with a pending new-time proposal" />
          <StatTile label="Awaiting customer response" value={counts.awaitingCustomer} href="/dashboard/visits?status=reschedule_proposed" hint="A new time has been proposed" />
          <StatTile label="Open change requests" value={counts.openChangeRequests} hint="Customer asked for a different time" />
          <StatTile label="Published projects" value={counts.publishedProjects} href="/dashboard/projects" />
          <StatTile label="New enquiries" value={counts.newEnquiries} href="/dashboard/enquiries?status=new" />
        </ul>
      </section>

      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <VisitPanel title="Newest pending requests" visits={recent} empty="No pending requests." mode="created" />
        <VisitPanel title="Next appointments" visits={upcoming} empty="No upcoming appointments." mode="appointment" />
      </div>

      <section aria-labelledby="notif-heading" className="mt-10 rounded-xl border border-dashed border-line-strong p-5">
        <h2 id="notif-heading" className="font-semibold">Notification delivery</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Email is not connected yet (Phase 5). Failed notifications and a retry button will appear here.
        </p>
      </section>
    </>
  );
}

function VisitPanel({
  title,
  visits,
  empty,
  mode,
}: {
  title: string;
  visits: VisitRequest[];
  empty: string;
  mode: "created" | "appointment";
}) {
  const id = title.toLowerCase().replace(/\s+/g, "-");
  return (
    <section aria-labelledby={id} className="rounded-xl border border-line bg-surface">
      <h2 id={id} className="border-b border-line px-5 py-4 font-semibold">{title}</h2>
      {visits.length === 0 ? (
        <p className="px-5 py-4 text-ink-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {visits.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div>
                <Link href={`/dashboard/visits/${v.id}`} className="font-medium text-brand underline-offset-4 hover:underline">
                  {v.contactName}
                </Link>
                <p className="text-sm text-ink-muted">
                  {v.projectName} ·{" "}
                  {mode === "appointment" && v.appointment
                    ? formatTimeRange(v.appointment)
                    : `requested ${formatDateTime(v.createdAt)}`}
                </p>
              </div>
              <VisitStatusBadge status={v.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
