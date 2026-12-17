import type { VisitRequest } from "./types";
import type { WorkflowState } from "./workflow";

export function workflowState(v: VisitRequest): WorkflowState {
  return {
    status: v.status,
    hasAppointment: v.appointment !== null,
    hasPendingProposal: v.pendingProposal?.status === "pending",
    hasOpenChangeRequest: v.openChangeRequest?.status === "open",
    appointmentStart: v.appointment?.start ?? null,
  };
}
