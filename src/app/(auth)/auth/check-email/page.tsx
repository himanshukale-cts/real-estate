import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <AuthCard
      title="Check your email"
      description="If the address is new to us, we've sent a link to verify it."
      footer={<Link href="/login" className="text-brand underline underline-offset-4">Back to sign in</Link>}
    >
      <ul className="list-disc space-y-2 pl-5 text-sm text-ink-muted">
        <li>Open the link and select the button on the page that opens to verify your account.</li>
        <li>The link expires after a limited time. If it has expired, sign in to request a new one.</li>
        <li>Can&apos;t find it? Check spam or promotions folders. Already have an account? Just sign in.</li>
      </ul>
    </AuthCard>
  );
}
