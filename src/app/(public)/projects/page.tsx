import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProjectCard } from "@/components/site/project-card";
import { ProjectFilters } from "@/components/site/project-filters";
import { getPublishedProjects } from "@/lib/data/public";
import { applyProjectFilters, hasActiveFilters, parseProjectFilters, projectFilterOptions } from "@/lib/projects/filters";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Projects</h1>
      <p className="mt-2 text-ink-muted">Filter by location, bedrooms or construction status.</p>
      <div className="mt-8">
        <Suspense fallback={<ResultsSkeleton />}>
          <FilteredProjects searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function FilteredProjects({ searchParams }: Pick<PageProps<"/projects">, "searchParams">) {
  const [params, projects] = await Promise.all([searchParams, getPublishedProjects()]);
  const filters = parseProjectFilters(params);
  const results = applyProjectFilters(projects, filters);

  return (
    <>
      <ProjectFilters filters={filters} options={projectFilterOptions(projects)} />
      <h2 className="mt-8 text-lg font-semibold" aria-live="polite">
        {results.length} {results.length === 1 ? "project" : "projects"}
        {hasActiveFilters(filters) ? " match your filters" : ""}
      </h2>
      {results.length > 0 ? (
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((p) => (
            <li key={p.id} className="flex">
              <ProjectCard project={p} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-line-strong p-6 text-ink-muted">
          No projects match these filters. Try removing one, or{" "}
          <Link href="/projects" className="text-brand underline underline-offset-4">clear all filters</Link>.
        </p>
      )}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-24 animate-pulse rounded-2xl bg-sand" />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-sand" />
        ))}
      </div>
    </div>
  );
}
