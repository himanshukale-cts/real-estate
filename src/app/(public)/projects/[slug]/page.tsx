import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectDetail } from "@/components/site/project-detail";
import { getAmenities, getPublishedProjectBySlug, getPublishedProjects } from "@/lib/data/public";

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);
  return { title: project?.name ?? "Project not found" };
}

export default function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-6xl animate-pulse px-4 py-12" aria-hidden="true" />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}

async function ProjectContent({ params }: Pick<PageProps<"/projects/[slug]">, "params">) {
  const { slug } = await params;
  const [project, amenities] = await Promise.all([getPublishedProjectBySlug(slug), getAmenities()]);
  // Drafts, unpublished and archived projects are simply not found publicly.
  if (!project) notFound();
  return <ProjectDetail project={project} amenities={amenities} />;
}
