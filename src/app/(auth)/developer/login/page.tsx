import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, FormSkeleton, readParam } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Developer login" };

/**
 * Same authentication service as customer sign-in. Access is decided by the
 * account's server-side role, not by which screen was used.
 */
export default function DeveloperLoginPage({ searchParams }: PageProps<"/developer/login">) {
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
      <Suspense fallback={<FormSkeleton />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/developer/login">, "searchParams">) {
  return <SignInForm next={await readParam(searchParams, "next")} portal="developer" />;
}
