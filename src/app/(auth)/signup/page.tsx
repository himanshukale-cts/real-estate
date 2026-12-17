import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_PROTOTYPE_NOTICE, AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";

export const metadata: Metadata = { title: "Create an account" };

/**
 * Signup always creates a customer. There is deliberately no role field;
 * in Phase 2 the database trigger assigns `customer` and ignores any role
 * sent in metadata.
 */
export default function SignupPage() {
  return (
    <AuthCard
      title="Create an account"
      description="You'll need a verified account to request site visits. Browsing and enquiries don't need one."
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/login" className="text-brand underline underline-offset-4">Sign in</Link>
        </p>
      }
    >
      <PrototypeForm ariaLabel="Create an account" className="space-y-4" notice={AUTH_PROTOTYPE_NOTICE}>
        <Field label="Full name" htmlFor="su-name">
          <input id="su-name" name="fullName" className="field" required autoComplete="name" maxLength={120} />
        </Field>
        <Field label="Email" htmlFor="su-email" hint="We'll send a link to verify this address.">
          <input id="su-email" name="email" type="email" className="field" required autoComplete="email" aria-describedby="su-email-hint" />
        </Field>
        <Field label="Phone" htmlFor="su-phone" optional>
          <input id="su-phone" name="phone" type="tel" className="field" autoComplete="tel" maxLength={30} />
        </Field>
        <Field label="Password" htmlFor="su-password" hint="At least 10 characters.">
          <input id="su-password" name="password" type="password" className="field" required minLength={10} autoComplete="new-password" aria-describedby="su-password-hint" />
        </Field>
        <div className="flex items-start gap-3">
          <input id="su-terms" name="terms" type="checkbox" required className="mt-1 size-4 accent-brand" />
          <label htmlFor="su-terms" className="text-sm text-ink-muted">
            I agree to the <Link href="/terms" className="text-brand underline underline-offset-4">terms</Link> and{" "}
            <Link href="/privacy" className="text-brand underline underline-offset-4">privacy notice</Link>.
          </label>
        </div>
        <Button type="submit" className="w-full">Create account</Button>
      </PrototypeForm>
    </AuthCard>
  );
}
