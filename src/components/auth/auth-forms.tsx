"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  confirmEmailLinkAction,
  forgotPasswordAction,
  resendVerificationAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  type AuthFormState,
} from "@/app/(auth)/actions";
import { FormField, FormMessage, SubmitButton } from "@/components/forms/form-bits";

const initial: AuthFormState = { status: "idle" };

export function SignInForm({ next, portal }: { next: string; portal: "customer" | "developer" }) {
  const [state, action] = useActionState(signInAction, initial);
  const p = portal === "developer" ? "dev" : "login";
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="portal" value={portal} />
        <FormMessage status={state.status} message={state.message} />
        <FormField id={`${p}-email`} label={portal === "developer" ? "Work email" : "Email"} error={state.fieldErrors?.email}>
          {(aria) => (
            <input {...aria} name="email" type="email" className="field" required autoComplete={portal === "developer" ? "username" : "email"} defaultValue={state.values?.email} />
          )}
        </FormField>
        <FormField id={`${p}-password`} label="Password" error={state.fieldErrors?.password}>
          {(aria) => <input {...aria} name="password" type="password" className="field" required autoComplete="current-password" />}
        </FormField>
        <Link href="/forgot-password" className="inline-block text-sm text-brand underline underline-offset-4">Forgot password?</Link>
        <SubmitButton className="w-full" pendingLabel="Signing in…">
          {portal === "developer" ? "Sign in to dashboard" : "Sign in"}
        </SubmitButton>
      </form>
      {state.unverifiedEmail && <ResendVerificationForm email={state.unverifiedEmail} />}
    </div>
  );
}

export function ResendVerificationForm({ email }: { email: string }) {
  const [state, action] = useActionState(resendVerificationAction, initial);
  return (
    <form action={action} className="rounded-lg border border-line bg-sand/50 p-3 text-sm">
      <input type="hidden" name="email" value={email} />
      {state.message ? (
        <p role="status">{state.message}</p>
      ) : (
        <SubmitButton variant="secondary" pendingLabel="Sending…">Send a new verification link</SubmitButton>
      )}
    </form>
  );
}

export function SignUpForm({ next }: { next: string }) {
  const [state, action] = useActionState(signUpAction, initial);
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage status={state.status} message={state.message} />
      <FormField id="su-name" label="Full name" error={state.fieldErrors?.fullName}>
        {(aria) => <input {...aria} name="fullName" className="field" required autoComplete="name" maxLength={120} defaultValue={v.fullName} />}
      </FormField>
      <FormField id="su-email" label="Email" hint="We'll send a link to verify this address." error={state.fieldErrors?.email}>
        {(aria) => <input {...aria} name="email" type="email" className="field" required autoComplete="email" defaultValue={v.email} />}
      </FormField>
      <FormField id="su-phone" label="Phone" optional error={state.fieldErrors?.phone}>
        {(aria) => <input {...aria} name="phone" type="tel" className="field" autoComplete="tel" maxLength={30} defaultValue={v.phone} />}
      </FormField>
      <FormField id="su-password" label="Password" hint="At least 10 characters, including a letter and a number." error={state.fieldErrors?.password}>
        {(aria) => <input {...aria} name="password" type="password" className="field" required minLength={10} autoComplete="new-password" />}
      </FormField>
      <div>
        <div className="flex items-start gap-3">
          <input
            id="su-terms"
            name="terms"
            type="checkbox"
            required
            className="mt-1 size-4 accent-brand"
            aria-invalid={state.fieldErrors?.terms ? true : undefined}
            aria-describedby={state.fieldErrors?.terms ? "su-terms-error" : undefined}
          />
          <label htmlFor="su-terms" className="text-sm text-ink-muted">
            I agree to the <Link href="/terms" className="text-brand underline underline-offset-4">terms</Link> and{" "}
            <Link href="/privacy" className="text-brand underline underline-offset-4">privacy notice</Link>.
          </label>
        </div>
        {state.fieldErrors?.terms && <p id="su-terms-error" className="mt-1.5 text-sm font-medium text-danger">{state.fieldErrors.terms}</p>}
      </div>
      <SubmitButton className="w-full" pendingLabel="Creating account…">Create account</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, initial);
  if (state.status === "success") return <FormMessage status="success" message={state.message} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage status={state.status} message={state.message} />
      <FormField id="fp-email" label="Email" error={state.fieldErrors?.email}>
        {(aria) => <input {...aria} name="email" type="email" className="field" required autoComplete="email" defaultValue={state.values?.email} />}
      </FormField>
      <SubmitButton className="w-full" pendingLabel="Sending…">Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPasswordAction, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage status={state.status} message={state.message} />
      <FormField id="rp-password" label="New password" hint="At least 10 characters, including a letter and a number." error={state.fieldErrors?.password}>
        {(aria) => <input {...aria} name="password" type="password" className="field" required minLength={10} autoComplete="new-password" />}
      </FormField>
      <FormField id="rp-confirm" label="Confirm new password" error={state.fieldErrors?.confirm}>
        {(aria) => <input {...aria} name="confirm" type="password" className="field" required minLength={10} autoComplete="new-password" />}
      </FormField>
      <SubmitButton className="w-full" pendingLabel="Updating…">Update password</SubmitButton>
    </form>
  );
}

export function ConfirmLinkForm({ tokenHash, type, next }: { tokenHash: string; type: string; next: string }) {
  const [state, action] = useActionState(confirmEmailLinkAction, initial);
  const label =
    type === "recovery" ? "Continue to reset password" : type === "invite" ? "Accept invitation" : "Confirm and continue";
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="next" value={next} />
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton className="w-full" pendingLabel="Checking link…">{label}</SubmitButton>
    </form>
  );
}
