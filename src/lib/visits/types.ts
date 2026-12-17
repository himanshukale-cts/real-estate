/** Visit domain types, mirroring the planned visit_* tables. */

export const VISIT_STATUSES = [
  "requested",
  "confirmed",
  "reschedule_proposed",
  "declined",
  "cancelled",
  "completed",
] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  reschedule_proposed: "New time proposed",
  declined: "Declined",
  cancelled: "Cancelled",
  completed: "Completed",
};

export type TimeRange = { start: string; end: string };

export type VisitProposal = TimeRange & {
  id: string;
  status: "pending" | "accepted" | "declined" | "superseded";
  createdAt: string;
};

export type VisitChangeRequest = TimeRange & {
  id: string;
  status: "open" | "applied" | "rejected" | "withdrawn";
  reason: string | null;
  createdAt: string;
};

export type VisitHistoryEntry = {
  id: string;
  at: string;
  event: string;
  fromStatus: VisitStatus | null;
  toStatus: VisitStatus;
  actorRole: "customer" | "developer_admin" | "system";
  /** Shown to the customer. Staff-only commentary never goes here. */
  customerMessage: string | null;
};

/** Staff-only. Lives in a separate table with no customer access policy. */
export type VisitStaffNote = { id: string; at: string; author: string; body: string };

export type VisitRequest = {
  id: string;
  reference: string;
  projectId: string;
  projectName: string;
  customerId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  partySize: number;
  message: string | null;
  status: VisitStatus;
  preferred: TimeRange;
  appointment: TimeRange | null;
  pendingProposal: VisitProposal | null;
  openChangeRequest: VisitChangeRequest | null;
  history: VisitHistoryEntry[];
  version: number;
  createdAt: string;
  updatedAt: string;
};

export const ACTIVE_VISIT_STATUSES: readonly VisitStatus[] = [
  "requested",
  "confirmed",
  "reschedule_proposed",
];
