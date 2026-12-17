import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PrototypeForm } from "@/components/ui/prototype-form";
import { ENQUIRY_STATUSES, getEnquiries, type EnquiryStatus } from "@/lib/data/dashboard";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "General enquiries" };

const labels: Record<EnquiryStatus, string> = { new: "New", contacted: "Contacted", closed: "Closed" };
const tones = { new: "info", contacted: "brand", closed: "neutral" } as const;

export default function EnquiriesPage({ searchParams }: PageProps<"/dashboard/enquiries">) {
  return (
    <>
      <PageHeader title="General enquiries" description="Questions sent without an account. These are separate from visit requests." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sand" aria-hidden="true" />}>
        <EnquiryList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function EnquiryList({ searchParams }: Pick<PageProps<"/dashboard/enquiries">, "searchParams">) {
  const raw = (await searchParams).status;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const status = ENQUIRY_STATUSES.includes(value as EnquiryStatus) ? (value as EnquiryStatus) : null;
  const enquiries = await getEnquiries(status);
  const tabs: { label: string; value: EnquiryStatus | null }[] = [{ label: "All", value: null }, ...ENQUIRY_STATUSES.map((s) => ({ label: labels[s], value: s }))];

  return (
    <>
      <nav aria-label="Filter by status" className="mb-6">
        <ul className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <li key={t.label}>
              <Link
                href={t.value ? `/dashboard/enquiries?status=${t.value}` : "/dashboard/enquiries"}
                aria-current={status === t.value ? "page" : undefined}
                className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-4 text-sm aria-[current=page]:border-brand aria-[current=page]:bg-brand aria-[current=page]:text-white"
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {enquiries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong p-6 text-ink-muted">No enquiries with this status.</p>
      ) : (
        <ul className="space-y-4">
          {enquiries.map((e) => (
            <li key={e.id} className="rounded-xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{e.name}</h2>
                  <p className="text-sm text-ink-muted">
                    {e.projectName ?? "General"} · received {formatDateTime(e.createdAt)} · prefers {e.preferredContact}
                  </p>
                </div>
                <Badge tone={tones[e.status]}>{labels[e.status]}</Badge>
              </div>
              <p className="mt-3">{e.message}</p>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <a href={`mailto:${e.email}`} className="text-brand underline underline-offset-4">{e.email}</a>
                {e.phone && <a href={`tel:${e.phone}`} className="text-brand underline underline-offset-4">{e.phone}</a>}
              </p>
              <PrototypeForm ariaLabel={`Update status for ${e.name}`} className="mt-4 flex flex-wrap items-end gap-3" notice="Prototype only — status not changed.">
                <div>
                  <label htmlFor={`es-${e.id}`} className="mb-1.5 block text-sm font-medium">Status</label>
                  <select id={`es-${e.id}`} name="status" className="field" defaultValue={e.status}>
                    {ENQUIRY_STATUSES.map((s) => (
                      <option key={s} value={s}>{labels[s]}</option>
                    ))}
                  </select>
                </div>
                <Button type="submit" variant="secondary">Update</Button>
              </PrototypeForm>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
