import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectDetail } from "@/components/site/project-detail";
import { PublicationBadge } from "@/components/status-badges";
import { getAmenityOptions, getProjectById } from "@/lib/data/dashboard";

export const metadata: Metadata = { title: "Preview project" };

export default function PreviewProjectPage({ params }: PageProps<"/dashboard/projects/[id]/preview">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sand" aria-hidden="true" />}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: Pick<PageProps<"/dashboard/projects/[id]/preview">, "params">) {
  const { id } = await params;
  const [project, amenities] = await Promise.all([getProjectById(id), getAmenityOptions()]);
  if (!project) notFound();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-dashed border-brand bg-brand-soft px-4 py-3">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          Preview — {project.publicationStatus === "published" ? "this is what visitors see" : "not visible to the public"}
          <PublicationBadge status={project.publicationStatus} />
        </p>
        <Link href={`/dashboard/projects/${project.id}`} className="text-brand underline underline-offset-4">Back to editing</Link>
      </div>
      <div className="-mx-4 sm:-mx-8">
        <ProjectDetail project={project} amenities={amenities} mode="preview" />
      </div>
    </>
  );
}
