import { Button } from "@/components/ui/button";
import { Field, Fieldset } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";
import { siteConfig } from "@/config/site";
import { TIMEZONE_LABEL, visitSlots } from "@/lib/format";
import { PreferredDateInput } from "./preferred-date-input";

type Contact = { fullName: string; email: string; phone: string };

/**
 * Phase 4 replaces PrototypeForm with a Server Action calling the
 * `request_visit` RPC. The customer id comes from the session, never from
 * this form; an idempotency key (hidden input) prevents duplicate requests.
 */
export function VisitRequestForm({ projectName, contact }: { projectName: string; contact: Contact }) {
  const { minLeadHours, maxDaysAhead } = siteConfig.visiting;
  return (
    <PrototypeForm
      ariaLabel={`Request a site visit to ${projectName}`}
      className="space-y-6"
      notice="Prototype only — no request was created. In the live site your request appears in My Visits as “Requested” and the team is notified."
    >
      <Fieldset legend="Your contact details" description="Pre-filled from your profile. Changes here apply to this request only.">
        <Field label="Full name" htmlFor="v-name">
          <input id="v-name" name="contactName" className="field" defaultValue={contact.fullName} required autoComplete="name" maxLength={120} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" htmlFor="v-phone">
            <input id="v-phone" name="contactPhone" type="tel" className="field" defaultValue={contact.phone} required autoComplete="tel" maxLength={30} />
          </Field>
          <Field label="Email" htmlFor="v-email" hint="Your account email. Change it from your profile.">
            <input id="v-email" name="contactEmail" type="email" className="field" defaultValue={contact.email} readOnly aria-describedby="v-email-hint" />
          </Field>
        </div>
        <Field label="Number of visitors" htmlFor="v-party">
          <select id="v-party" name="partySize" className="field" defaultValue="2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </Field>
      </Fieldset>

      <Fieldset
        legend="Preferred time"
        description={`This is a preference, not a booking. The team will confirm it or suggest another time. Times are in ${TIMEZONE_LABEL}.`}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preferred date" htmlFor="v-date" hint={`At least ${minLeadHours} hours from now.`}>
            <PreferredDateInput
              id="v-date"
              name="preferredDate"
              timeZone={siteConfig.businessTimezone}
              minLeadHours={minLeadHours}
              maxDaysAhead={maxDaysAhead}
              describedBy="v-date-hint"
            />
          </Field>
          <Field label="Preferred time" htmlFor="v-time">
            <select id="v-time" name="preferredTime" className="field" required defaultValue="">
              <option value="" disabled>Choose a time</option>
              {visitSlots().map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Anything we should know?" htmlFor="v-message" optional>
          <textarea id="v-message" name="message" rows={3} className="field" maxLength={1000} />
        </Field>
      </Fieldset>

      <Button type="submit" className="w-full sm:w-auto">Send visit request</Button>
    </PrototypeForm>
  );
}
