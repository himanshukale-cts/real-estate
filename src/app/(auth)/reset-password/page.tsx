import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="Set the password you'll use to sign in.">
      <Suspense fallback={<FormSkeleton />}>
        <ResetContent />
      </Suspense>
    </AuthCard>
  );
}

/** Only reachable with the session created by a recovery or invitation link. */
async function ResetContent() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <p className="text-ink-muted">
        This page needs a valid reset link. Links expire after a short time —{" "}
        <Link href="/forgot-password" className="text-brand underline underline-offset-4">request a new one</Link>.
      </p>
    );
  }
  return <ResetPasswordForm />;
}
