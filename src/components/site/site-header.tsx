import Link from "next/link";
import { NavLink } from "@/components/ui/nav-link";
import { siteConfig } from "@/config/site";

const links = [
  { href: "/projects", label: "Projects" },
  { href: "/contact", label: "Contact" },
];

const navLinkClass =
  "rounded-md px-3 py-2 text-ink-muted hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-brand";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="font-display text-xl font-semibold tracking-tight text-ink">
          {siteConfig.name}
        </Link>

        {/* Desktop */}
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink key={l.href} href={l.href} className={navLinkClass}>
              {l.label}
            </NavLink>
          ))}
          <NavLink href="/account" className={navLinkClass}>
            My visits
          </NavLink>
          <Link
            href="/login"
            className="ml-2 rounded-lg border border-line-strong px-4 py-2 font-medium text-ink hover:bg-sand"
          >
            Sign in
          </Link>
        </nav>

        {/* Mobile: native disclosure, works without JavaScript */}
        <details className="group relative md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border border-line-strong px-3 font-medium [&::-webkit-details-marker]:hidden">
            Menu
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 transition-transform group-open:rotate-180" fill="currentColor">
              <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          </summary>
          <nav
            aria-label="Main"
            className="absolute right-0 z-20 mt-2 flex w-56 flex-col rounded-xl border border-line bg-surface p-2 shadow-lg"
          >
            {links.map((l) => (
              <NavLink key={l.href} href={l.href} className={`${navLinkClass} py-3`}>
                {l.label}
              </NavLink>
            ))}
            <NavLink href="/account" className={`${navLinkClass} py-3`}>
              My visits
            </NavLink>
            <Link href="/login" className="rounded-md px-3 py-3 font-medium text-brand hover:bg-brand-soft">
              Sign in
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
