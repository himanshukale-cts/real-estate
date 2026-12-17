import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_PROTOTYPE_NOTICE, AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PrototypeForm } from "@/components/ui/prototype-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Sign in"
      description="Sign in to request site visits and manage My Visits."
      footer={
        <>
          <p>
            New here?{" "}
            <Link href="/signup" className="text-brand underline underline-offset-4">Create an account</Link>
          </p>
          <p>
            Staff member?{" "}
            <Link href="/developer/login" className="text-brand underline underline-offset-4">Developer login</Link>
          </p>
        </>
      }
    >
      <PrototypeForm ariaLabel="Sign in" className="space-y-4" notice={AUTH_PROTOTYPE_NOTICE}>
        <Field label="Email" htmlFor="login-email">
          <input id="login-email" name="email" type="email" className="field" required autoComplete="email" />
        </Field>
        <Field label="Password" htmlFor="login-password">
          <input id="login-password" name="password" type="password" className="field" required autoComplete="current-password" />
        </Field>
        <div className="flex items-center justify-between gap-4">
          <Link href="/forgot-password" className="text-sm text-brand underline underline-offset-4">Forgot password?</Link>
        </div>
        <Button type="submit" className="w-full">Sign in</Button>
      </PrototypeForm>
    </AuthCard>
  );
}
