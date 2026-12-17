import { formatDateTime } from "@/lib/format";
import type { VisitHistoryEntry } from "@/lib/visits/types";

const actorLabel = {
  customer: { customer: "You", staff: "Customer" },
  developer_admin: { customer: "Developer team", staff: "Staff" },
  system: { customer: "System", staff: "System" },
} as const;

/** Customer-visible status history. Staff notes are a separate component and data source. */
export function VisitHistory({ entries, audience }: { entries: VisitHistoryEntry[]; audience: "customer" | "staff" }) {
  return (
    <ol className="relative space-y-6 border-l-2 border-line pl-6">
      {[...entries].reverse().map((e) => (
        <li key={e.id} className="relative">
          <span aria-hidden="true" className="absolute -left-[1.95rem] top-1 size-3.5 rounded-full border-2 border-surface bg-brand" />
          <p className="font-medium">{e.event}</p>
          <p className="text-sm text-ink-muted">
            <time dateTime={e.at}>{formatDateTime(e.at)}</time> · {actorLabel[e.actorRole][audience]}
          </p>
          {e.customerMessage && (
            <blockquote className="mt-2 rounded-lg bg-sand px-3 py-2 text-sm">{e.customerMessage}</blockquote>
          )}
        </li>
      ))}
    </ol>
  );
}
