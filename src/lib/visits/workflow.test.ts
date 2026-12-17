import { describe, expect, it } from "vitest";
import { availableActions, nextStatus, type WorkflowState } from "./workflow";

const now = new Date("2027-01-10T06:00:00Z");
const base: WorkflowState = {
  status: "requested",
  hasAppointment: false,
  hasPendingProposal: false,
  hasOpenChangeRequest: false,
  appointmentStart: null,
};

describe("visit workflow", () => {
  it("lets only the developer confirm an initial request", () => {
    expect(availableActions(base, "customer", now)).not.toContain("confirm");
    expect(nextStatus(base, "developer_admin", "confirm", now)).toBe("confirmed");
  });

  it("does not confirm a proposal until the customer accepts it", () => {
    const proposed = nextStatus(base, "developer_admin", "propose", now);
    expect(proposed).toBe("reschedule_proposed");
    const state = { ...base, status: proposed, hasPendingProposal: true };
    expect(availableActions(state, "developer_admin", now)).not.toContain("confirm");
    expect(nextStatus(state, "customer", "accept_proposal", now)).toBe("confirmed");
  });

  it("keeps an existing appointment when the customer declines a proposal", () => {
    const state: WorkflowState = {
      ...base,
      status: "reschedule_proposed",
      hasAppointment: true,
      hasPendingProposal: true,
      appointmentStart: "2027-01-20T05:00:00Z",
    };
    expect(nextStatus(state, "customer", "decline_proposal", now)).toBe("confirmed");
    expect(nextStatus({ ...state, hasAppointment: false }, "customer", "decline_proposal", now)).toBe(
      "requested",
    );
  });

  it("keeps a confirmed visit confirmed while a customer change request is open", () => {
    const confirmed: WorkflowState = {
      ...base,
      status: "confirmed",
      hasAppointment: true,
      appointmentStart: "2027-01-20T05:00:00Z",
    };
    expect(nextStatus(confirmed, "customer", "request_change", now)).toBe("confirmed");
    const withChange = { ...confirmed, hasOpenChangeRequest: true };
    expect(availableActions(withChange, "customer", now)).not.toContain("request_change");
    expect(availableActions(withChange, "developer_admin", now)).toEqual(
      expect.arrayContaining(["confirm_change", "reject_change"]),
    );
  });

  it("only allows completion after the appointment has started", () => {
    const future: WorkflowState = {
      ...base,
      status: "confirmed",
      hasAppointment: true,
      appointmentStart: "2027-01-20T05:00:00Z",
    };
    expect(availableActions(future, "developer_admin", now)).not.toContain("complete");
    const past = { ...future, appointmentStart: "2027-01-09T05:00:00Z" };
    expect(nextStatus(past, "developer_admin", "complete", now)).toBe("completed");
  });

  it("rejects actions from terminal states and customer-only/developer-only crossover", () => {
    for (const status of ["declined", "cancelled", "completed"] as const) {
      expect(availableActions({ ...base, status }, "customer", now)).toEqual([]);
      expect(availableActions({ ...base, status }, "developer_admin", now)).toEqual([]);
    }
    expect(() => nextStatus(base, "customer", "decline", now)).toThrow();
    expect(() => nextStatus(base, "developer_admin", "accept_proposal", now)).toThrow();
  });

  it("does not allow declining when an appointment already exists", () => {
    const state: WorkflowState = {
      ...base,
      status: "reschedule_proposed",
      hasAppointment: true,
      hasPendingProposal: true,
      appointmentStart: "2027-01-20T05:00:00Z",
    };
    expect(availableActions(state, "developer_admin", now)).not.toContain("decline");
  });
});
