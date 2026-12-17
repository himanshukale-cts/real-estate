/**
 * Visit workflow: the allowed transitions.
 *
 * IMPORTANT: this TypeScript copy is for UI hints only (which buttons to show).
 * From Phase 2 the authoritative rules live in Postgres RPC functions, which
 * must reject any transition not listed here regardless of what the UI sends.
 * Keep both in sync; workflow.test.ts documents the expected matrix.
 */
import type { VisitStatus } from "./types";

export type CustomerAction = "request_change" | "accept_proposal" | "decline_proposal" | "cancel";
export type DeveloperAction =
  | "confirm"
  | "propose"
  | "decline"
  | "cancel"
  | "complete"
  | "confirm_change"
  | "reject_change";
export type Actor = "customer" | "developer_admin";
export type VisitAction = CustomerAction | DeveloperAction;

export type WorkflowState = {
  status: VisitStatus;
  hasAppointment: boolean;
  hasPendingProposal: boolean;
  hasOpenChangeRequest: boolean;
  /** ISO timestamp of the confirmed appointment start, if any. */
  appointmentStart: string | null;
};

export const TERMINAL_STATUSES: readonly VisitStatus[] = ["declined", "cancelled", "completed"];

export function isTerminal(status: VisitStatus) {
  return TERMINAL_STATUSES.includes(status);
}

export function availableActions(state: WorkflowState, actor: Actor, now: Date): VisitAction[] {
  const { status, hasAppointment, hasPendingProposal, hasOpenChangeRequest, appointmentStart } =
    state;
  if (isTerminal(status)) return [];

  if (actor === "customer") {
    switch (status) {
      case "requested":
        return ["request_change", "cancel"];
      case "reschedule_proposed":
        return hasPendingProposal ? ["accept_proposal", "decline_proposal", "cancel"] : ["cancel"];
      case "confirmed":
        return hasOpenChangeRequest ? ["cancel"] : ["request_change", "cancel"];
    }
  }

  switch (status) {
    case "requested":
      return ["confirm", "propose", "decline", "cancel"];
    case "reschedule_proposed":
      // With an existing appointment, the right way out is cancel — not decline.
      return hasAppointment ? ["propose", "cancel"] : ["propose", "decline", "cancel"];
    case "confirmed": {
      const actions: DeveloperAction[] = [];
      if (hasOpenChangeRequest) actions.push("confirm_change", "reject_change");
      actions.push("propose", "cancel");
      const started = appointmentStart !== null && new Date(appointmentStart) <= now;
      if (started) actions.push("complete");
      return actions;
    }
  }
  return [];
}

/** Status after an allowed action. Throws for actions that are not allowed. */
export function nextStatus(
  state: WorkflowState,
  actor: Actor,
  action: VisitAction,
  now: Date,
): VisitStatus {
  if (!availableActions(state, actor, now).includes(action)) {
    throw new Error(`Action "${action}" is not allowed for ${actor} in status "${state.status}"`);
  }
  switch (action) {
    case "request_change":
    case "confirm_change":
    case "reject_change":
      return state.status; // requested stays requested; confirmed stays confirmed
    case "confirm":
    case "accept_proposal":
      return "confirmed";
    case "propose":
      return "reschedule_proposed";
    case "decline_proposal":
      // An existing appointment is preserved; otherwise the request goes back for review.
      return state.hasAppointment ? "confirmed" : "requested";
    case "decline":
      return "declined";
    case "cancel":
      return "cancelled";
    case "complete":
      return "completed";
  }
}

export const ACTION_LABELS: Record<VisitAction, string> = {
  request_change: "Request a different time",
  accept_proposal: "Accept proposed time",
  decline_proposal: "Decline proposed time",
  cancel: "Cancel visit",
  confirm: "Confirm requested time",
  propose: "Propose another time",
  decline: "Decline request",
  complete: "Mark visit completed",
  confirm_change: "Confirm customer's new time",
  reject_change: "Keep current appointment",
};
