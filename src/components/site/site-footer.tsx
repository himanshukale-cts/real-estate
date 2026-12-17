import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-display text-lg font-semibold">{siteConfig.name}</p>
          <p className="mt-2 text-sm text-ink-muted">{siteConfig.tagline}</p>
          <p className="mt-2 text-sm text-ink-muted">
            {siteConfig.officeAddress ?? "Office address to be supplied."}
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="space-y-2 text-sm">
            <li><Link className="text-ink-muted underline-offset-4 hover:text-ink hover:underline" href="/projects">Projects</Link></li>
            <li><Link className="text-ink-muted underline-offset-4 hover:text-ink hover:underline" href="/contact">Contact</Link></li>
            <li><Link className="text-ink-muted underline-offset-4 hover:text-ink hover:underline" href="/privacy">Privacy</Link></li>
            <li><Link className="text-ink-muted underline-offset-4 hover:text-ink hover:underline" href="/terms">Terms</Link></li>
            <li><Link className="text-ink-muted underline-offset-4 hover:text-ink hover:underline" href="/developer/login">Developer login</Link></li>
          </ul>
        </nav>
        <div className="rounded-xl border border-dashed border-warning/50 bg-warning-soft/60 p-4 text-sm">
          <p className="font-semibold">Prototype screens</p>
          <p className="mt-1 text-ink-muted">Not access-controlled yet — for review only.</p>
          <ul className="mt-2 space-y-1">
            <li><Link className="text-brand underline underline-offset-4" href="/account/visits">Customer account</Link></li>
            <li><Link className="text-brand underline underline-offset-4" href="/dashboard">Developer dashboard</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
