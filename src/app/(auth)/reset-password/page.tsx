import type { Metadata } from "next";
import { AUTH_PROTOTYPE_NOTICE, AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="You reached this page from a password reset link.">
      <PrototypeForm ariaLabel="Set a new password" className="space-y-4" notice={AUTH_PROTOTYPE_NOTICE}>
        <Field label="New password" htmlFor="rp-password" hint="At least 10 characters.">
          <input id="rp-password" name="password" type="password" className="field" required minLength={10} autoComplete="new-password" aria-describedby="rp-password-hint" />
        </Field>
        <Field label="Confirm new password" htmlFor="rp-confirm">
          <input id="rp-confirm" name="confirm" type="password" className="field" required minLength={10} autoComplete="new-password" />
        </Field>
        <Button type="submit" className="w-full">Update password</Button>
      </PrototypeForm>
    </AuthCard>
  );
}
