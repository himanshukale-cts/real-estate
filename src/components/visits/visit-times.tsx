import { formatTimeRange } from "@/lib/format";
import type { VisitRequest } from "@/lib/visits/types";

/**
 * Preferred time, confirmed appointment, pending proposal and open change
 * request are always shown separately — never merged into one "time".
 */
export function VisitTimes({ visit, audience }: { visit: VisitRequest; audience: "customer" | "staff" }) {
  const rows: { term: string; value: string; note?: string; emphasis?: boolean }[] = [];

  if (visit.appointment) {
    rows.push({
      term: "Confirmed appointment",
      value: formatTimeRange(visit.appointment),
      emphasis: true,
      note:
        visit.status === "reschedule_proposed"
          ? "Still valid unless the new proposed time is accepted."
          : visit.openChangeRequest
            ? "Still valid until a new time is agreed."
            : undefined,
    });
  }
  rows.push({
    term: audience === "customer" ? "Your preferred time" : "Customer's preferred time",
    value: formatTimeRange(visit.preferred),
    note: !visit.appointment && visit.status === "requested" ? "Not yet confirmed — this is not a reservation." : undefined,
  });
  if (visit.pendingProposal?.status === "pending") {
    rows.push({
      term: "Proposed new time",
      value: formatTimeRange(visit.pendingProposal),
      note: audience === "customer" ? "Waiting for your response." : "Waiting for the customer to accept or decline.",
      emphasis: true,
    });
  }
  if (visit.openChangeRequest?.status === "open") {
    rows.push({
      term: audience === "customer" ? "Your requested change" : "Customer's requested change",
      value: formatTimeRange(visit.openChangeRequest),
      note: visit.openChangeRequest.reason ? `Reason: ${visit.openChangeRequest.reason}` : undefined,
    });
  }

  return (
    <dl className="divide-y divide-line rounded-xl border border-line bg-surface">
      {rows.map((r) => (
        <div key={r.term} className="grid gap-1 px-4 py-3 sm:grid-cols-[14rem_1fr]">
          <dt className="text-sm font-medium text-ink-muted">{r.term}</dt>
          <dd>
            <span className={r.emphasis ? "font-semibold" : ""}>{r.value}</span>
            {r.note && <span className="mt-0.5 block text-sm text-ink-muted">{r.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
