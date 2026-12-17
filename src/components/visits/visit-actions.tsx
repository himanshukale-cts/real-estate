import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";
import { siteConfig } from "@/config/site";
import { formatTimeRange, visitSlots } from "@/lib/format";
import { workflowState } from "@/lib/visits/state";
import { VISIT_STATUS_LABELS, type VisitRequest } from "@/lib/visits/types";
import { ACTION_LABELS, availableActions, nextStatus, type Actor, type VisitAction } from "@/lib/visits/workflow";
import { PreferredDateInput } from "./preferred-date-input";

const destructive: VisitAction[] = ["cancel", "decline", "decline_proposal"];

/**
 * Renders only the actions the workflow allows for this actor and state.
 * Hiding a button is not the security boundary — Phase 2+ RPCs re-check
 * every transition, ownership and the row `version` (conflict detection).
 */
export function VisitActions({ visit, actor, now }: { visit: VisitRequest; actor: Actor; now: Date }) {
  const state = workflowState(visit);
  const actions = availableActions(state, actor, now);
  const party = actor === "customer" ? "the team" : "the customer";

  if (actions.length === 0) {
    return <p className="text-ink-muted">No further actions — this visit is {VISIT_STATUS_LABELS[visit.status].toLowerCase()}.</p>;
  }

  return (
    <ul className="space-y-3">
      {actions.map((action) => {
        const to = nextStatus(state, actor, action, now);
        const notice =
          `Prototype only — “${ACTION_LABELS[action]}” was not applied. ` +
          (to === visit.status
            ? `In the live site the status would stay “${VISIT_STATUS_LABELS[to]}” and ${party} would be notified.`
            : `In the live site the status would change to “${VISIT_STATUS_LABELS[to]}” and ${party} would be notified.`);
        const fid = `${visit.id}-${action}`;
        const needsInput = ["request_change", "propose", "decline", "cancel", "reject_change"].includes(action);
        const hidden = (
          <>
            <input type="hidden" name="visitId" value={visit.id} />
            <input type="hidden" name="expectedVersion" value={visit.version} />
            <input type="hidden" name="action" value={action} />
            {action === "accept_proposal" && visit.pendingProposal && (
              <input type="hidden" name="proposalId" value={visit.pendingProposal.id} />
            )}
          </>
        );

        if (!needsInput) {
          return (
            <li key={action} className="rounded-xl border border-line bg-surface p-4">
              <PrototypeForm ariaLabel={ACTION_LABELS[action]} notice={notice}>
                {hidden}
                {action === "accept_proposal" && visit.pendingProposal && (
                  <p className="mb-3 text-sm text-ink-muted">Confirms {formatTimeRange(visit.pendingProposal)}.</p>
                )}
                {action === "confirm" && (
                  <p className="mb-3 text-sm text-ink-muted">Confirms the customer&apos;s preferred time: {formatTimeRange(visit.preferred)}.</p>
                )}
                {action === "confirm_change" && visit.openChangeRequest && (
                  <p className="mb-3 text-sm text-ink-muted">Replaces the appointment with {formatTimeRange(visit.openChangeRequest)}.</p>
                )}
                {action === "complete" && <p className="mb-3 text-sm text-ink-muted">Use after the visit has taken place.</p>}
                <Button type="submit" variant={destructive.includes(action) ? "danger" : "primary"}>
                  {ACTION_LABELS[action]}
                </Button>
              </PrototypeForm>
            </li>
          );
        }

        return (
          <li key={action}>
            <details className="group rounded-xl border border-line bg-surface">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                <span className={destructive.includes(action) ? "text-danger" : ""}>{ACTION_LABELS[action]}</span>
                <span aria-hidden="true" className="text-ink-muted transition-transform group-open:rotate-90">›</span>
              </summary>
              <div className="border-t border-line p-4">
                <PrototypeForm ariaLabel={ACTION_LABELS[action]} notice={notice} className="space-y-4">
                  {hidden}
                  {(action === "request_change" || action === "propose") && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label={action === "propose" ? "Proposed date" : "New preferred date"} htmlFor={`${fid}-date`}>
                        <PreferredDateInput
                          id={`${fid}-date`}
                          name="date"
                          timeZone={siteConfig.businessTimezone}
                          minLeadHours={action === "propose" ? 1 : siteConfig.visiting.minLeadHours}
                          maxDaysAhead={siteConfig.visiting.maxDaysAhead}
                        />
                      </Field>
                      <Field label={action === "propose" ? "Proposed time" : "New preferred time"} htmlFor={`${fid}-time`}>
                        <select id={`${fid}-time`} name="time" className="field" required defaultValue="">
                          <option value="" disabled>Choose a time</option>
                          {visitSlots().map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                  )}
                  {action === "request_change" && visit.appointment && (
                    <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm">
                      Your current appointment ({formatTimeRange(visit.appointment)}) stays in place until the team
                      agrees a new time.
                    </p>
                  )}
                  {action === "propose" && visit.appointment && (
                    <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm">
                      The existing appointment ({formatTimeRange(visit.appointment)}) stays valid unless the customer
                      accepts this proposal.
                    </p>
                  )}
                  <Field
                    label={actor === "customer" ? "Note for the team" : "Message to the customer"}
                    htmlFor={`${fid}-msg`}
                    optional={action !== "decline"}
                    hint={actor === "developer_admin" ? "Visible to the customer. Use staff notes for internal comments." : undefined}
                  >
                    <textarea
                      id={`${fid}-msg`}
                      name="message"
                      rows={2}
                      className="field"
                      maxLength={500}
                      required={action === "decline"}
                      aria-describedby={actor === "developer_admin" ? `${fid}-msg-hint` : undefined}
                    />
                  </Field>
                  <Button type="submit" variant={destructive.includes(action) ? "danger" : "primary"}>
                    {action === "cancel" ? "Yes, cancel this visit" : ACTION_LABELS[action]}
                  </Button>
                </PrototypeForm>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
