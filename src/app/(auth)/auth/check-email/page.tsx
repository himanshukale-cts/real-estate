import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <AuthCard
      title="Check your email"
      description="We've sent a verification link to the address you signed up with."
      footer={<Link href="/login" className="text-brand underline underline-offset-4">Back to sign in</Link>}
    >
      <ul className="list-disc space-y-2 pl-5 text-sm text-ink-muted">
        <li>Open the link on this device to verify your account and continue.</li>
        <li>The link expires after a limited time. If it has expired, sign in again to get a new one.</li>
        <li>Can&apos;t find it? Check spam or promotions folders.</li>
      </ul>
      <p className="mt-6 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm">
        Prototype only — no email has been sent. Email delivery is set up in Phase 5.
      </p>
    </AuthCard>
  );
}
