import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_PROTOTYPE_NOTICE, AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";

export const metadata: Metadata = { title: "Developer login" };

/**
 * Same authentication service as customer sign-in. Access is decided by the
 * account's server-side role, not by which screen was used.
 */
export default function DeveloperLoginPage() {
  return (
    <AuthCard
      tone="staff"
      title="Developer login"
      description={
        <>
          For the developer&apos;s staff. Accounts are created by an administrator — there is no public
          registration. Customer accounts signing in here are taken to My Visits.
        </>
      }
      footer={
        <p>
          Looking for your visits?{" "}
          <Link href="/login" className="text-brand underline underline-offset-4">Customer sign in</Link>
        </p>
      }
    >
      <PrototypeForm ariaLabel="Developer login" className="space-y-4" notice={AUTH_PROTOTYPE_NOTICE}>
        <Field label="Work email" htmlFor="dev-email">
          <input id="dev-email" name="email" type="email" className="field" required autoComplete="username" />
        </Field>
        <Field label="Password" htmlFor="dev-password">
          <input id="dev-password" name="password" type="password" className="field" required autoComplete="current-password" />
        </Field>
        <Link href="/forgot-password" className="inline-block text-sm text-brand underline underline-offset-4">Forgot password?</Link>
        <Button type="submit" className="w-full">Sign in to dashboard</Button>
      </PrototypeForm>
    </AuthCard>
  );
}
