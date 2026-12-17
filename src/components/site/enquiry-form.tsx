import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";

/**
 * General enquiry — available without an account. Kept separate from visit
 * requests; enquiries are never attached to an account by matching email.
 * Phase 4: Server Action with validation, rate limiting and Turnstile.
 */
export function EnquiryForm({ projectName, idPrefix = "enq" }: { projectName?: string; idPrefix?: string }) {
  const id = (s: string) => `${idPrefix}-${s}`;
  return (
    <PrototypeForm
      ariaLabel="General enquiry"
      className="space-y-4"
      notice="Prototype only — your enquiry was not sent or saved. In the live site, the sales team receives it by email and in the dashboard."
    >
      {projectName && <input type="hidden" name="project" value={projectName} />}
      <Field label="Full name" htmlFor={id("name")}>
        <input id={id("name")} name="name" className="field" required autoComplete="name" maxLength={120} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" htmlFor={id("email")}>
          <input id={id("email")} name="email" type="email" className="field" required autoComplete="email" maxLength={200} />
        </Field>
        <Field label="Phone" htmlFor={id("phone")} optional>
          <input id={id("phone")} name="phone" type="tel" className="field" autoComplete="tel" maxLength={30} />
        </Field>
      </div>
      <Field label="Preferred contact method" htmlFor={id("contact")}>
        <select id={id("contact")} name="preferredContact" className="field" defaultValue="email">
          <option value="email">Email</option>
          <option value="phone">Phone call</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </Field>
      <Field label="Your question" htmlFor={id("message")}>
        <textarea id={id("message")} name="message" rows={4} className="field" required maxLength={2000} />
      </Field>
      <div className="flex items-start gap-3">
        <input id={id("consent")} name="consent" type="checkbox" required className="mt-1 size-4 accent-brand" />
        <label htmlFor={id("consent")} className="text-sm text-ink-muted">
          I agree to be contacted about this enquiry. See the{" "}
          <a href="/privacy" className="text-brand underline underline-offset-4">privacy notice</a>.
          <span className="block">[Consent wording to be approved by the client.]</span>
        </label>
      </div>
      <Button type="submit">Send enquiry</Button>
    </PrototypeForm>
  );
}
