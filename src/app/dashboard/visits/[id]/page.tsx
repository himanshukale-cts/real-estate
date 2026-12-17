import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VisitStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";
import { VisitActions } from "@/components/visits/visit-actions";
import { VisitHistory } from "@/components/visits/visit-history";
import { VisitTimes } from "@/components/visits/visit-times";
import { dashboardNow, getStaffNotes, getVisitById } from "@/lib/data/dashboard";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Visit request" };

export default function DashboardVisitPage({ params }: PageProps<"/dashboard/visits/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sand" aria-hidden="true" />}>
      <VisitDetail params={params} />
    </Suspense>
  );
}

async function VisitDetail({ params }: Pick<PageProps<"/dashboard/visits/[id]">, "params">) {
  const { id } = await params;
  const [visit, notes] = await Promise.all([getVisitById(id), getStaffNotes(id)]);
  if (!visit) notFound();

  return (
    <article>
      <Link href="/dashboard/visits" className="text-sm text-brand underline underline-offset-4">← All visit requests</Link>
      <div className="mb-8 mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{visit.contactName}</h1>
        <VisitStatusBadge status={visit.status} />
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-8">
          <section aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="mb-3 text-lg font-semibold">Request</h2>
            <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-line bg-surface p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-ink-muted">Reference</dt><dd>{visit.reference}</dd></div>
              <div><dt className="text-ink-muted">Project</dt><dd>{visit.projectName}</dd></div>
              <div><dt className="text-ink-muted">Phone</dt><dd><a href={`tel:${visit.contactPhone}`} className="text-brand underline underline-offset-4">{visit.contactPhone}</a></dd></div>
              <div><dt className="text-ink-muted">Email</dt><dd><a href={`mailto:${visit.contactEmail}`} className="break-all text-brand underline underline-offset-4">{visit.contactEmail}</a></dd></div>
              <div><dt className="text-ink-muted">Visitors</dt><dd>{visit.partySize}</dd></div>
              <div><dt className="text-ink-muted">Received</dt><dd>{formatDateTime(visit.createdAt)}</dd></div>
              {visit.message && <div className="sm:col-span-2"><dt className="text-ink-muted">Customer&apos;s note</dt><dd>{visit.message}</dd></div>}
            </dl>
          </section>

          <section aria-labelledby="schedule-heading">
            <h2 id="schedule-heading" className="mb-3 text-lg font-semibold">Schedule</h2>
            <VisitTimes visit={visit} audience="staff" />
          </section>

          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="mb-1 text-lg font-semibold">History</h2>
            <p className="mb-4 text-sm text-ink-muted">The customer sees this history and its messages.</p>
            <VisitHistory entries={visit.history} audience="staff" />
          </section>
        </div>

        <div className="space-y-8">
          <section aria-labelledby="actions-heading">
            <h2 id="actions-heading" className="mb-3 text-lg font-semibold">Actions</h2>
            <VisitActions visit={visit} actor="developer_admin" now={dashboardNow()} />
          </section>

          <section aria-labelledby="notes-heading" className="rounded-xl border-2 border-accent/30 bg-accent-soft/50 p-4">
            <h2 id="notes-heading" className="text-lg font-semibold">Staff notes</h2>
            <p className="mb-4 text-sm text-ink-muted">Internal only — never shown to the customer.</p>
            {notes.length === 0 ? (
              <p className="text-sm text-ink-muted">No notes yet.</p>
            ) : (
              <ul className="space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-lg bg-surface p-3 text-sm">
                    <p>{n.body}</p>
                    <p className="mt-1 text-xs text-ink-muted">{n.author} · <time dateTime={n.at}>{formatDateTime(n.at)}</time></p>
                  </li>
                ))}
              </ul>
            )}
            <PrototypeForm ariaLabel="Add staff note" className="mt-4 space-y-3" notice="Prototype only — note not saved.">
              <Field label="Add a note" htmlFor="note-body">
                <textarea id="note-body" name="body" rows={3} className="field" required maxLength={2000} />
              </Field>
              <Button type="submit" variant="secondary">Save note</Button>
            </PrototypeForm>
          </section>
        </div>
      </div>
    </article>
  );
}
