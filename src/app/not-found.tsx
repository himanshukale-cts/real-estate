import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center px-4 py-20">
      <p className="text-sm font-semibold uppercase tracking-widest text-accent">404</p>
      <h1 className="mt-2 font-display text-4xl font-semibold">Page not found</h1>
      <p className="mt-3 text-ink-muted">
        This page doesn&apos;t exist, or the project is no longer listed.
      </p>
      <ButtonLink href="/projects" className="mt-6">Browse projects</ButtonLink>
    </main>
  );
}
