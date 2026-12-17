import "./guard";
import type {
  TimeRange,
  VisitHistoryEntry,
  VisitRequest,
  VisitStaffNote,
  VisitStatus,
} from "@/lib/visits/types";

/*
 * SAMPLE DATA — Phase 1 prototype only. All people, emails (example.com) and
 * phone numbers are fictitious. Times are written in the assumed business
 * timezone (+05:30) and stored as UTC, as the database will.
 */

/** The signed-in customer shown in /account prototypes. */
export const DEMO_CUSTOMER = {
  id: "cust-a",
  fullName: "Sample Customer A",
  email: "customer.a@example.com",
  phone: "+00 0000 000001",
  preferredContact: "phone" as const,
};

function slot(date: string, time: string, minutes = 30): TimeRange {
  const start = new Date(`${date}T${time}:00+05:30`);
  return { start: start.toISOString(), end: new Date(start.getTime() + minutes * 60_000).toISOString() };
}

function h(
  id: string,
  at: string,
  event: string,
  fromStatus: VisitStatus | null,
  toStatus: VisitStatus,
  actorRole: VisitHistoryEntry["actorRole"],
  customerMessage: string | null = null,
): VisitHistoryEntry {
  return { id, at, event, fromStatus, toStatus, actorRole, customerMessage };
}

type Seed = {
  n: number;
  customer: { id: string; name: string };
  project: { id: string; name: string };
  status: VisitStatus;
  preferred: TimeRange;
  createdAt: string;
} & Partial<Pick<VisitRequest, "appointment" | "pendingProposal" | "openChangeRequest" | "history" | "message">>;

function visit(s: Seed): VisitRequest {
  const letter = s.customer.id.slice(-1);
  return {
    id: `visit-${s.n}`,
    reference: `SV-${String(1000 + s.n)}`,
    projectId: s.project.id,
    projectName: s.project.name,
    customerId: s.customer.id,
    contactName: s.customer.name,
    contactEmail: `customer.${letter}@example.com`,
    contactPhone: `+00 0000 00000${s.n % 10}`,
    partySize: 1 + (s.n % 3),
    message: s.message ?? null,
    status: s.status,
    preferred: s.preferred,
    appointment: s.appointment ?? null,
    pendingProposal: s.pendingProposal ?? null,
    openChangeRequest: s.openChangeRequest ?? null,
    history: s.history ?? [h(`h${s.n}-1`, s.createdAt, "Visit requested", null, "requested", "customer")],
    version: (s.history?.length ?? 1),
    createdAt: s.createdAt,
    updatedAt: s.history?.at(-1)?.at ?? s.createdAt,
  };
}

const LV = { id: "prj-lakeview", name: "Lakeview Heights" };
const OP = { id: "prj-orchard", name: "Orchard Park" };
const HT = { id: "prj-hillcrest", name: "Hillcrest Towers" };
const SV = { id: "prj-station", name: "Station View" };
const A = { id: "cust-a", name: "Sample Customer A" };
const cust = (l: string) => ({ id: `cust-${l}`, name: `Sample Customer ${l.toUpperCase()}` });

export const DEMO_VISITS: VisitRequest[] = [
  visit({
    n: 1, customer: A, project: LV, status: "requested",
    preferred: slot("2026-12-22", "10:30"), createdAt: "2026-12-16T08:12:00Z",
    message: "Would like to see a 3 bedroom unit.",
  }),
  visit({
    n: 2, customer: A, project: OP, status: "confirmed",
    preferred: slot("2026-12-27", "15:00"), appointment: slot("2026-12-28", "15:00"), createdAt: "2026-12-09T10:00:00Z",
    history: [
      h("h2-1", "2026-12-09T10:00:00Z", "Visit requested", null, "requested", "customer"),
      h("h2-2", "2026-12-10T05:20:00Z", "New time proposed", "requested", "reschedule_proposed", "developer_admin",
        "The site office is closed on the 27th. Could you visit on the 28th at 15:00 instead?"),
      h("h2-3", "2026-12-10T13:02:00Z", "Proposed time accepted", "reschedule_proposed", "confirmed", "customer"),
    ],
  }),
  visit({
    n: 3, customer: A, project: HT, status: "reschedule_proposed",
    preferred: slot("2026-12-20", "11:00"), createdAt: "2026-12-14T06:45:00Z",
    pendingProposal: { id: "prop-3", ...slot("2026-12-21", "12:00"), status: "pending", createdAt: "2026-12-15T04:30:00Z" },
    history: [
      h("h3-1", "2026-12-14T06:45:00Z", "Visit requested", null, "requested", "customer"),
      h("h3-2", "2026-12-15T04:30:00Z", "New time proposed", "requested", "reschedule_proposed", "developer_admin",
        "Our sales team is fully booked on the 20th. Would the 21st at 12:00 work?"),
    ],
  }),
  visit({
    n: 4, customer: A, project: SV, status: "completed",
    preferred: slot("2026-11-20", "16:00"), appointment: slot("2026-11-20", "16:00"), createdAt: "2026-11-12T09:00:00Z",
    history: [
      h("h4-1", "2026-11-12T09:00:00Z", "Visit requested", null, "requested", "customer"),
      h("h4-2", "2026-11-13T05:00:00Z", "Visit confirmed", "requested", "confirmed", "developer_admin"),
      h("h4-3", "2026-11-20T12:30:00Z", "Visit completed", "confirmed", "completed", "developer_admin"),
    ],
  }),
  visit({
    n: 5, customer: cust("b"), project: LV, status: "confirmed",
    preferred: slot("2026-12-23", "11:30"), appointment: slot("2026-12-23", "11:30"), createdAt: "2026-12-11T07:00:00Z",
    openChangeRequest: { id: "chg-5", ...slot("2026-12-26", "16:00"), status: "open", reason: "Travel plans changed.", createdAt: "2026-12-16T15:10:00Z" },
    history: [
      h("h5-1", "2026-12-11T07:00:00Z", "Visit requested", null, "requested", "customer"),
      h("h5-2", "2026-12-11T09:30:00Z", "Visit confirmed", "requested", "confirmed", "developer_admin"),
      h("h5-3", "2026-12-16T15:10:00Z", "Different time requested", "confirmed", "confirmed", "customer",
        "Existing appointment kept until the team responds."),
    ],
  }),
  visit({
    n: 6, customer: cust("c"), project: OP, status: "reschedule_proposed",
    preferred: slot("2026-12-24", "10:00"), appointment: slot("2026-12-24", "10:00"), createdAt: "2026-12-08T06:00:00Z",
    pendingProposal: { id: "prop-6", ...slot("2026-12-24", "14:00"), status: "pending", createdAt: "2026-12-16T06:00:00Z" },
    history: [
      h("h6-1", "2026-12-08T06:00:00Z", "Visit requested", null, "requested", "customer"),
      h("h6-2", "2026-12-08T09:00:00Z", "Visit confirmed", "requested", "confirmed", "developer_admin"),
      h("h6-3", "2026-12-16T06:00:00Z", "New time proposed", "confirmed", "reschedule_proposed", "developer_admin",
        "Could we move your visit to 14:00 the same day? Your 10:00 appointment stands unless you accept."),
    ],
  }),
  visit({
    n: 7, customer: cust("d"), project: HT, status: "confirmed",
    preferred: slot("2026-12-15", "12:00"), appointment: slot("2026-12-15", "12:00"), createdAt: "2026-12-05T11:00:00Z",
    history: [
      h("h7-1", "2026-12-05T11:00:00Z", "Visit requested", null, "requested", "customer"),
      h("h7-2", "2026-12-06T05:00:00Z", "Visit confirmed", "requested", "confirmed", "developer_admin"),
    ],
  }),
  visit({
    n: 8, customer: cust("e"), project: LV, status: "declined",
    preferred: slot("2026-12-19", "17:30"), createdAt: "2026-12-12T13:00:00Z",
    history: [
      h("h8-1", "2026-12-12T13:00:00Z", "Visit requested", null, "requested", "customer"),
      h("h8-2", "2026-12-13T05:00:00Z", "Request declined", "requested", "declined", "developer_admin",
        "Site visits are paused that weekend for safety works. Please request another date."),
    ],
  }),
  visit({
    n: 9, customer: cust("f"), project: OP, status: "cancelled",
    preferred: slot("2026-12-21", "10:00"), createdAt: "2026-12-10T08:00:00Z",
    history: [
      h("h9-1", "2026-12-10T08:00:00Z", "Visit requested", null, "requested", "customer"),
      h("h9-2", "2026-12-11T18:00:00Z", "Visit cancelled", "requested", "cancelled", "customer"),
    ],
  }),
  visit({ n: 10, customer: cust("g"), project: HT, status: "requested", preferred: slot("2026-12-29", "11:00"), createdAt: "2026-12-16T12:20:00Z" }),
  visit({ n: 11, customer: cust("h"), project: LV, status: "requested", preferred: slot("2026-12-30", "15:30"), createdAt: "2026-12-17T03:40:00Z" }),
  visit({ n: 12, customer: cust("i"), project: OP, status: "requested", preferred: slot("2027-01-03", "10:30"), createdAt: "2026-12-17T05:05:00Z" }),
];

/** Staff-only notes. Only dashboard prototypes import this. */
export const DEMO_STAFF_NOTES: Record<string, VisitStaffNote[]> = {
  "visit-5": [
    { id: "n5-1", at: "2026-12-16T15:30:00Z", author: "Sales team", body: "Check whether the 26th clashes with the model flat refit." },
  ],
  "visit-7": [
    { id: "n7-1", at: "2026-12-15T07:40:00Z", author: "Sales team", body: "Customer attended; interested in a 3 bedroom on a higher floor." },
  ],
};
