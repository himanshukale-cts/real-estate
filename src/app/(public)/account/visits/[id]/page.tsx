import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VisitStatusBadge } from "@/components/status-badges";
import { VisitActions } from "@/components/visits/visit-actions";
import { VisitHistory } from "@/components/visits/visit-history";
import { VisitTimes } from "@/components/visits/visit-times";
import { getMyVisit } from "@/lib/data/account";
import { currentTime } from "@/lib/data/clock";

export const metadata: Metadata = { title: "Visit details" };

export default function MyVisitPage({ params }: PageProps<"/account/visits/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-sand" aria-hidden="true" />}>
      <MyVisit params={params} />
    </Suspense>
  );
}

async function MyVisit({ params }: Pick<PageProps<"/account/visits/[id]">, "params">) {
  const { id } = await params;
  // Live version: RLS returns nothing for another customer's id, so this 404s.
  const visit = await getMyVisit(id);
  if (!visit) notFound();

  return (
    <article className="space-y-8">
      <div>
        <Link href="/account/visits" className="text-sm text-brand underline underline-offset-4">← All visits</Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-semibold">{visit.projectName}</h2>
          <VisitStatusBadge status={visit.status} />
        </div>
        <p className="text-sm text-ink-muted">Ref. {visit.reference}</p>
      </div>

      <section aria-labelledby="times-heading">
        <h3 id="times-heading" className="mb-3 text-lg font-semibold">Schedule</h3>
        <VisitTimes visit={visit} audience="customer" />
      </section>

      <section aria-labelledby="actions-heading">
        <h3 id="actions-heading" className="mb-3 text-lg font-semibold">What you can do</h3>
        <VisitActions visit={visit} actor="customer" now={currentTime()} />
      </section>

      <section aria-labelledby="details-heading">
        <h3 id="details-heading" className="mb-3 text-lg font-semibold">Request details</h3>
        <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-line bg-surface p-4 text-sm sm:grid-cols-2">
          <div><dt className="text-ink-muted">Contact name</dt><dd>{visit.contactName}</dd></div>
          <div><dt className="text-ink-muted">Phone</dt><dd>{visit.contactPhone}</dd></div>
          <div><dt className="text-ink-muted">Email</dt><dd>{visit.contactEmail}</dd></div>
          <div><dt className="text-ink-muted">Visitors</dt><dd>{visit.partySize}</dd></div>
          {visit.message && <div className="sm:col-span-2"><dt className="text-ink-muted">Your note</dt><dd>{visit.message}</dd></div>}
        </dl>
      </section>

      <section aria-labelledby="history-heading">
        <h3 id="history-heading" className="mb-4 text-lg font-semibold">History</h3>
        <VisitHistory entries={visit.history} audience="customer" />
      </section>
    </article>
  );
}
