import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VisitRequestForm } from "@/components/visits/visit-request-form";
import { getCurrentCustomer } from "@/lib/data/account";
import { getPublishedProjectBySlug, getPublishedProjects } from "@/lib/data/public";

export const metadata: Metadata = { title: "Request a site visit" };

export async function generateStaticParams() {
  return (await getPublishedProjects()).map((p) => ({ slug: p.slug }));
}

export default function VisitRequestPage({ params }: PageProps<"/projects/[slug]/visit">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-sand" aria-hidden="true" />}>
        <VisitRequestContent params={params} />
      </Suspense>
    </div>
  );
}

async function VisitRequestContent({ params }: Pick<PageProps<"/projects/[slug]/visit">, "params">) {
  const { slug } = await params;
  const [project, customer] = await Promise.all([getPublishedProjectBySlug(slug), getCurrentCustomer()]);
  if (!project) notFound();

  return (
    <>
      <Link href={`/projects/${project.slug}`} className="text-sm text-brand underline underline-offset-4">
        ← Back to {project.name}
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        Request a site visit
      </h1>
      <p className="mt-2 text-lg text-ink-muted">
        {project.name} · {project.locality}
      </p>

      <div className="mt-6 rounded-xl border border-info/30 bg-info-soft p-4 text-sm">
        <p className="font-semibold">How this works in the live site</p>
        <p className="mt-1">
          You&apos;ll be asked to sign in with a verified account first, then returned to this page for{" "}
          {project.name}. In this prototype you are shown as <strong>{customer.fullName}</strong> (sample).
        </p>
      </div>

      <div className="mt-8">
        {project.acceptingVisits ? (
          <VisitRequestForm projectName={project.name} contact={customer} />
        ) : (
          <p className="rounded-xl border border-dashed border-line-strong p-6 text-ink-muted">
            Site visits are not open for {project.name} yet.{" "}
            <Link href={`/projects/${project.slug}`} className="text-brand underline underline-offset-4">
              Send an enquiry instead
            </Link>
            .
          </p>
        )}
      </div>
    </>
  );
}
