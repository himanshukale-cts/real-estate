import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, FormSkeleton, readParam } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title="Sign in"
      description="Sign in to request site visits and manage My Visits."
      footer={
        <>
          <p>
            New here?{" "}
            <Suspense fallback={<Link href="/signup" className="text-brand underline underline-offset-4">Create an account</Link>}>
              <SignupLink searchParams={searchParams} />
            </Suspense>
          </p>
          <p>
            Staff member?{" "}
            <Link href="/developer/login" className="text-brand underline underline-offset-4">Developer login</Link>
          </p>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  return <SignInForm next={await readParam(searchParams, "next")} portal="customer" />;
}

/** Keeps the return destination when switching to signup (validated server-side). */
async function SignupLink({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const next = await readParam(searchParams, "next");
  const href = next ? `/signup?next=${encodeURIComponent(next)}` : "/signup";
  return <Link href={href} className="text-brand underline underline-offset-4">Create an account</Link>;
}
