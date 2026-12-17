import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";
import { getCurrentCustomer } from "@/lib/data/account";

export const metadata: Metadata = { title: "Profile" };

/**
 * Only name, phone and preferred contact are editable here (column-level
 * grants in Phase 2). Email changes go through Supabase Auth re-verification.
 * There is no role field — roles are not user-editable anywhere.
 */
export default async function ProfilePage() {
  const me = await getCurrentCustomer();
  return (
    <div className="max-w-xl">
      <PrototypeForm ariaLabel="Profile" className="space-y-4" notice="Prototype only — profile changes were not saved.">
        <Field label="Full name" htmlFor="p-name">
          <input id="p-name" name="fullName" className="field" defaultValue={me.fullName} required autoComplete="name" maxLength={120} />
        </Field>
        <Field label="Phone" htmlFor="p-phone">
          <input id="p-phone" name="phone" type="tel" className="field" defaultValue={me.phone} autoComplete="tel" maxLength={30} />
        </Field>
        <Field label="Preferred contact method" htmlFor="p-contact">
          <select id="p-contact" name="preferredContact" className="field" defaultValue={me.preferredContact}>
            <option value="email">Email</option>
            <option value="phone">Phone call</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        </Field>
        <Field label="Email" htmlFor="p-email" hint="Changing your email requires verifying the new address (available in Phase 2).">
          <input id="p-email" type="email" className="field" defaultValue={me.email} readOnly aria-describedby="p-email-hint" />
        </Field>
        <Button type="submit">Save changes</Button>
      </PrototypeForm>

      <section aria-labelledby="security-heading" className="mt-10 rounded-xl border border-line bg-surface p-5">
        <h2 id="security-heading" className="font-semibold">Password and sign-out</h2>
        <p className="mt-1 text-sm text-ink-muted">Change your password via “Forgot password”. Sign-out arrives with authentication in Phase 2.</p>
      </section>
    </div>
  );
}
