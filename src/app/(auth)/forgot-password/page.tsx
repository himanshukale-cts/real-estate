import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Reset your password"
      description="Enter your account email. If an account exists, we'll send a reset link."
      footer={<Link href="/login" className="text-brand underline underline-offset-4">Back to sign in</Link>}
    >
      {/* The live response is identical whether or not the email exists, to avoid account enumeration. */}
      <PrototypeForm
        ariaLabel="Request password reset"
        className="space-y-4"
        notice="Prototype only — no email was sent. Live message: “If an account exists for that email, a reset link is on its way.”"
      >
        <Field label="Email" htmlFor="fp-email">
          <input id="fp-email" name="email" type="email" className="field" required autoComplete="email" />
        </Field>
        <Button type="submit" className="w-full">Send reset link</Button>
      </PrototypeForm>
    </AuthCard>
  );
}
