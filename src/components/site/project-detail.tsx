import Link from "next/link";
import { ConstructionBadge } from "@/components/status-badges";
import { SampleBadge } from "@/components/ui/badge";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { PlaceholderImage } from "@/components/ui/placeholder-image";
import { formatBytes } from "@/lib/format";
import { areaSummary, type Amenity, type Project } from "@/lib/projects/types";
import { ContactActions } from "./contact-actions";
import { EnquiryForm } from "./enquiry-form";

/**
 * Project page body. Shared by the public page and the dashboard preview so
 * the developer previews exactly what visitors will see.
 */
export function ProjectDetail({
  project,
  amenities,
  mode = "public",
}: {
  project: Project;
  amenities: Amenity[];
  mode?: "public" | "preview";
}) {
  const projectAmenities = amenities.filter((a) => project.amenityIds.includes(a.id));
  const visitHref = `/projects/${project.slug}/visit`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {mode === "public" && (
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-muted">
          <ol className="flex flex-wrap gap-2">
            <li><Link href="/" className="underline-offset-4 hover:underline">Home</Link><span aria-hidden="true"> /</span></li>
            <li><Link href="/projects" className="underline-offset-4 hover:underline">Projects</Link><span aria-hidden="true"> /</span></li>
            <li aria-current="page" className="text-ink">{project.name}</li>
          </ol>
        </nav>
      )}

      <header className="mb-8">
        <div className="mb-3 flex flex-wrap gap-2">
          <ConstructionBadge status={project.constructionStatus} />
          <SampleBadge />
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{project.name}</h1>
        <p className="mt-2 text-lg text-ink-muted">
          {project.locality}, {project.city}
        </p>
        {project.registrationNumber && (
          <p className="mt-1 text-sm text-ink-muted">Registration no. {project.registrationNumber}</p>
        )}
      </header>

      {/* Gallery */}
      <section aria-labelledby="gallery-heading" className="mb-12">
        <h2 id="gallery-heading" className="sr-only">Gallery</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <PlaceholderImage
            label={project.cover?.altText ?? `${project.name} — cover image to be supplied`}
            caption="Cover image to be supplied"
            aspect="aspect-[16/10]"
            className="md:col-span-2 md:row-span-2 md:aspect-auto md:h-full"
          />
          {project.gallery.slice(0, 2).map((m) => (
            <PlaceholderImage key={m.id} label={m.altText} caption={m.caption} aspect="aspect-[16/10]" />
          ))}
        </div>
        {project.gallery.length > 2 && (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {project.gallery.slice(2).map((m) => (
              <li key={m.id}>
                <PlaceholderImage label={m.altText} caption={m.caption} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-12">
          <section aria-labelledby="overview-heading">
            <h2 id="overview-heading" className="font-display text-2xl font-semibold">Overview</h2>
            <p className="mt-3 max-w-prose leading-relaxed text-ink">{project.overview}</p>
          </section>

          <section aria-labelledby="config-heading">
            <h2 id="config-heading" className="font-display text-2xl font-semibold">Configurations</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
              <table className="w-full min-w-[28rem] text-left">
                <caption className="sr-only">Available configurations for {project.name}</caption>
                <thead className="bg-sand text-sm">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Type</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Area</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {project.configurations.map((c) => (
                    <tr key={c.id} className="border-t border-line">
                      <th scope="row" className="px-4 py-3 font-medium">{c.label}</th>
                      <td className="px-4 py-3 text-ink-muted">{areaSummary(c)}</td>
                      <td className="px-4 py-3 text-ink-muted">{c.priceOnRequest ? "On request" : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="amenities-heading">
            <h2 id="amenities-heading" className="font-display text-2xl font-semibold">Amenities</h2>
            {projectAmenities.length > 0 ? (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {projectAmenities.map((a) => (
                  <li key={a.id} className="flex items-center gap-2">
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m5 10 3.5 3.5L15 7" />
                    </svg>
                    {a.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-ink-muted">Amenities to be announced.</p>
            )}
          </section>

          <section aria-labelledby="brochure-heading">
            <h2 id="brochure-heading" className="font-display text-2xl font-semibold">Brochure</h2>
            {project.brochure ? (
              <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface p-4">
                <div>
                  <p className="font-medium">{project.brochure.fileName ?? "Project brochure"}</p>
                  <p className="text-sm text-ink-muted">
                    PDF{project.brochure.sizeBytes ? `, ${formatBytes(project.brochure.sizeBytes)}` : ""}
                  </p>
                </div>
                {project.brochure.url ? (
                  <a href={project.brochure.url} className={buttonClasses("secondary")} download>
                    Download brochure
                  </a>
                ) : (
                  <p className="text-sm text-ink-muted">Sample entry — no file is uploaded in the prototype.</p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-ink-muted">A brochure is not available for this project yet.</p>
            )}
          </section>

          <section aria-labelledby="enquiry-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 id="enquiry-heading" className="font-display text-2xl font-semibold">Ask a question</h2>
            <p className="mb-5 mt-1 text-ink-muted">No account needed. The sales team will reply using your preferred method.</p>
            <EnquiryForm projectName={project.name} idPrefix="project-enq" />
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start" aria-label="Visit and contact">
          <section aria-labelledby="visit-heading" className="rounded-2xl border border-line bg-surface p-5">
            <h2 id="visit-heading" className="font-display text-xl font-semibold">Visit the site</h2>
            {project.acceptingVisits ? (
              <>
                <p className="mt-2 text-sm text-ink-muted">
                  Choose a preferred date and time. The team will confirm it or suggest another time — a
                  preferred time is not a reservation.
                </p>
                {mode === "public" ? (
                  <ButtonLink href={visitHref} className="mt-4 w-full">
                    Request a site visit
                  </ButtonLink>
                ) : (
                  <span className={buttonClasses("primary", "md", "mt-4 w-full")} aria-disabled="true">
                    Request a site visit (disabled in preview)
                  </span>
                )}
                <p className="mt-2 text-xs text-ink-muted">Requires a verified account.</p>
              </>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">
                Site visits are not open for this project yet. Send a question below or contact the team.
              </p>
            )}
          </section>
          <section aria-labelledby="contact-heading" className="rounded-2xl border border-line bg-surface p-5">
            <h2 id="contact-heading" className="font-display text-xl font-semibold">Talk to the team</h2>
            <div className="mt-3">
              <ContactActions projectName={project.name} layout="stack" />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
