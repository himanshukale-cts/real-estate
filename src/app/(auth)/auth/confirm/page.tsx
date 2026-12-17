import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, FormSkeleton, readParam } from "@/components/auth/auth-card";
import { ConfirmLinkForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Confirm", robots: { index: false, follow: false } };

/**
 * Landing page for email links. Verification happens only when the user
 * presses the button (a POST), so link scanners can't consume the token.
 */
export default function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  return (
    <AuthCard title="Almost there" description="Confirm to continue.">
      <Suspense fallback={<FormSkeleton rows={0} />}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Confirm({ searchParams }: Pick<PageProps<"/auth/confirm">, "searchParams">) {
  const [tokenHash, type, next] = await Promise.all([
    readParam(searchParams, "token_hash"),
    readParam(searchParams, "type"),
    readParam(searchParams, "next"),
  ]);
  if (!tokenHash || !type) {
    return (
      <p className="text-ink-muted">
        This link is incomplete. Try opening it again from the email, or{" "}
        <Link href="/login" className="text-brand underline underline-offset-4">sign in</Link>.
      </p>
    );
  }
  return <ConfirmLinkForm tokenHash={tokenHash} type={type} next={next} />;
}
