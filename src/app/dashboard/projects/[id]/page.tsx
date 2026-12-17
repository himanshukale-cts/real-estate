import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProjectEditor } from "@/components/dashboard/project-editor";
import { countActiveVisitsForProject, getAmenityOptions, getProjectById } from "@/lib/data/dashboard";

export const metadata: Metadata = { title: "Edit project" };

export default function EditProjectPage({ params }: PageProps<"/dashboard/projects/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sand" aria-hidden="true" />}>
      <EditProject params={params} />
    </Suspense>
  );
}

async function EditProject({ params }: Pick<PageProps<"/dashboard/projects/[id]">, "params">) {
  const { id } = await params;
  const [project, amenities, activeVisitCount] = await Promise.all([
    getProjectById(id),
    getAmenityOptions(),
    countActiveVisitsForProject(id),
  ]);
  if (!project) notFound();

  return (
    <>
      <Link href="/dashboard/projects" className="text-sm text-brand underline underline-offset-4">← All projects</Link>
      <div className="mt-3">
        <PageHeader title={project.name} description={`${project.locality}, ${project.city}`} />
      </div>
      <ProjectEditor project={project} amenities={amenities} activeVisitCount={activeVisitCount} />
    </>
  );
}
