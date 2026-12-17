import Link from "next/link";
import { ConstructionBadge } from "@/components/status-badges";
import { SampleBadge } from "@/components/ui/badge";
import { PlaceholderImage } from "@/components/ui/placeholder-image";
import { bedroomSummary, type Project } from "@/lib/projects/types";

export function ProjectCard({ project, headingLevel = "h3" }: { project: Project; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-shadow hover:shadow-md">
      <PlaceholderImage
        label={project.cover?.altText ?? `${project.name} — image to be supplied`}
        className="rounded-none border-0 border-b"
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ConstructionBadge status={project.constructionStatus} />
          <SampleBadge />
        </div>
        <Heading className="font-display text-xl font-semibold">
          {/* Stretched link: whole card is clickable, one tab stop */}
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {project.name}
          </Link>
        </Heading>
        <p className="text-ink-muted">
          {project.locality}, {project.city}
        </p>
        <p className="mt-auto text-sm text-ink">{bedroomSummary(project)}</p>
      </div>
    </article>
  );
}
