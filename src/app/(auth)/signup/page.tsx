import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, FormSkeleton, readParam } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Create an account" };

/**
 * Signup always creates a customer. There is no role field; the database
 * trigger assigns `customer` and ignores anything sent in metadata.
 */
export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthCard
      title="Create an account"
      description="You'll need a verified account to request site visits. Browsing and enquiries don't need one."
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/login" className="text-brand underline underline-offset-4">Sign in</Link>
        </p>
      }
    >
      <Suspense fallback={<FormSkeleton rows={4} />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  return <SignUpForm next={await readParam(searchParams, "next")} />;
}
