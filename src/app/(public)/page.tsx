import Link from "next/link";
import { ContactActions } from "@/components/site/contact-actions";
import { ProjectCard } from "@/components/site/project-card";
import { ButtonLink } from "@/components/ui/button";
import { PlaceholderImage } from "@/components/ui/placeholder-image";
import { siteConfig } from "@/config/site";
import { getFeaturedProjects } from "@/lib/data/public";

export default async function HomePage() {
  const featured = await getFeaturedProjects();

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">{siteConfig.name}</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Homes built and handed over by one developer
            </h1>
            <p className="mt-4 max-w-prose text-lg text-ink-muted">
              [Sample introduction — the developer will supply approved copy.] Browse current projects,
              download brochures and request a site visit.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/projects">View projects</ButtonLink>
              <ButtonLink href="/contact" variant="secondary">Contact the team</ButtonLink>
            </div>
          </div>
          <PlaceholderImage label="Hero image to be supplied" caption="Hero image to be supplied" aspect="aspect-[5/4]" />
        </div>
      </section>

      <section aria-labelledby="featured-heading" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="featured-heading" className="font-display text-3xl font-semibold">Featured projects</h2>
          <Link href="/projects" className="text-brand underline underline-offset-4">All projects</Link>
        </div>
        {featured.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <li key={p.id} className="flex">
                <ProjectCard project={p} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-muted">No featured projects right now.</p>
        )}
      </section>

      <section aria-labelledby="visits-heading" className="border-y border-line bg-brand-soft/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="visits-heading" className="font-display text-3xl font-semibold">How site visits work</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              ["Request", "Pick a project and a preferred date and time. You'll need a verified account."],
              ["We confirm or suggest", "The team confirms your time, or proposes another one if it isn't available."],
              ["You decide", "Accept a suggested time, ask for a different one, or cancel — all from My Visits."],
            ].map(([title, body], i) => (
              <li key={title} className="rounded-2xl border border-line bg-surface p-5">
                <p className="font-display text-3xl font-semibold text-accent" aria-hidden="true">{i + 1}</p>
                <h3 className="mt-2 text-lg font-semibold">
                  <span className="sr-only">Step {i + 1}: </span>{title}
                </h3>
                <p className="mt-1 text-ink-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="contact-band" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 id="contact-band" className="font-display text-3xl font-semibold">Have a question first?</h2>
        <p className="mb-6 mt-2 text-ink-muted">Call, message on WhatsApp or send an enquiry — no account needed.</p>
        <ContactActions />
      </section>
    </>
  );
}
