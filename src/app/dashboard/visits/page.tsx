import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/dashboard/page-header";
import { VisitStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { getAllProjects, parseVisitQuery, searchVisits, type VisitQuery } from "@/lib/data/dashboard";
import { formatDateTime, formatTimeRange, TIMEZONE_LABEL } from "@/lib/format";
import { VISIT_STATUSES, VISIT_STATUS_LABELS } from "@/lib/visits/types";

export const metadata: Metadata = { title: "Visit requests" };

export default function VisitsPage({ searchParams }: PageProps<"/dashboard/visits">) {
  return (
    <>
      <PageHeader title="Visit requests" description={`Search by name, email, phone or reference. Dates are in ${TIMEZONE_LABEL}.`} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sand" aria-hidden="true" />}>
        <VisitResults searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function pageHref(query: VisitQuery, page: number) {
  const p = new URLSearchParams();
  if (query.q) p.set("q", query.q);
  if (query.projectId) p.set("project", query.projectId);
  if (query.status) p.set("status", query.status);
  if (query.from) p.set("from", query.from);
  if (query.to) p.set("to", query.to);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `/dashboard/visits?${s}` : "/dashboard/visits";
}

async function VisitResults({ searchParams }: Pick<PageProps<"/dashboard/visits">, "searchParams">) {
  const query = parseVisitQuery(await searchParams);
  const [result, projects] = await Promise.all([searchVisits(query), getAllProjects()]);
  const filtered = Boolean(query.q || query.projectId || query.status || query.from || query.to);

  return (
    <>
      <form method="get" action="/dashboard/visits" role="search" aria-label="Filter visit requests" className="rounded-xl border border-line bg-surface p-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[2fr_1.5fr_1.2fr_1fr_1fr_auto] xl:items-end">
          <div>
            <label htmlFor="vf-q" className="mb-1.5 block text-sm font-medium">Search</label>
            <input id="vf-q" name="q" type="search" className="field" defaultValue={query.q ?? ""} placeholder="Name, email, phone, ref." />
          </div>
          <div>
            <label htmlFor="vf-project" className="mb-1.5 block text-sm font-medium">Project</label>
            <select id="vf-project" name="project" className="field" defaultValue={query.projectId ?? ""}>
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}{p.publicationStatus === "archived" ? " (archived)" : ""}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="vf-status" className="mb-1.5 block text-sm font-medium">Status</label>
            <select id="vf-status" name="status" className="field" defaultValue={query.status ?? ""}>
              <option value="">Any status</option>
              {VISIT_STATUSES.map((s) => (
                <option key={s} value={s}>{VISIT_STATUS_LABELS[s]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="vf-from" className="mb-1.5 block text-sm font-medium">From</label>
            <input id="vf-from" name="from" type="date" className="field" defaultValue={query.from ?? ""} />
          </div>
          <div>
            <label htmlFor="vf-to" className="mb-1.5 block text-sm font-medium">To</label>
            <input id="vf-to" name="to" type="date" className="field" defaultValue={query.to ?? ""} />
          </div>
          <div className="flex gap-2">
            <Button type="submit">Apply</Button>
            {filtered && (
              <Link href="/dashboard/visits" className="inline-flex min-h-11 items-center px-2 text-brand underline underline-offset-4">Clear</Link>
            )}
          </div>
        </div>
      </form>

      <h2 className="mt-6 text-sm font-medium text-ink-muted" aria-live="polite">
        {result.total} {result.total === 1 ? "request" : "requests"}
        {filtered ? " match" : ""} · page {result.page} of {result.pageCount}
      </h2>

      {result.rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-line-strong p-6 text-ink-muted">No visit requests match these filters.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <caption className="sr-only">Visit requests, newest first</caption>
            <thead className="bg-sand">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                <th scope="col" className="px-4 py-3 font-semibold">Project</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Preferred</th>
                <th scope="col" className="px-4 py-3 font-semibold">Confirmed appointment</th>
                <th scope="col" className="px-4 py-3 font-semibold">Received</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((v) => (
                <tr key={v.id} className="border-t border-line align-top">
                  <th scope="row" className="px-4 py-3 font-medium">
                    <Link href={`/dashboard/visits/${v.id}`} className="text-brand underline-offset-4 hover:underline">{v.contactName}</Link>
                    <span className="block font-normal text-ink-muted">{v.reference} · {v.contactPhone}</span>
                  </th>
                  <td className="px-4 py-3">{v.projectName}</td>
                  <td className="px-4 py-3">
                    <VisitStatusBadge status={v.status} />
                    {v.openChangeRequest?.status === "open" && <span className="mt-1 block text-xs text-warning">Change requested</span>}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{formatTimeRange(v.preferred)}</td>
                  <td className="px-4 py-3">{v.appointment ? formatTimeRange(v.appointment) : <span className="text-ink-muted">—</span>}</td>
                  <td className="px-4 py-3 text-ink-muted">{formatDateTime(v.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result.pageCount > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-4">
          {result.page > 1 ? (
            <Link href={pageHref(query, result.page - 1)} className="text-brand underline underline-offset-4">← Previous</Link>
          ) : <span />}
          <ul className="flex gap-1">
            {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                <Link
                  href={pageHref(query, n)}
                  aria-current={n === result.page ? "page" : undefined}
                  className="inline-flex size-10 items-center justify-center rounded-lg border border-line aria-[current=page]:border-brand aria-[current=page]:bg-brand aria-[current=page]:text-white"
                >
                  <span className="sr-only">Page </span>{n}
                </Link>
              </li>
            ))}
          </ul>
          {result.page < result.pageCount ? (
            <Link href={pageHref(query, result.page + 1)} className="text-brand underline underline-offset-4">Next →</Link>
          ) : <span />}
        </nav>
      )}
    </>
  );
}
