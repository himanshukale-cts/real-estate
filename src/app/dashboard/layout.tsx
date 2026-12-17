import type { Metadata } from "next";
import Link from "next/link";
import { NavLink } from "@/components/ui/nav-link";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: `%s · Dashboard · ${siteConfig.name}` },
  robots: { index: false, follow: false },
};

const sections = [
  { href: "/dashboard", label: "Overview", exact: true },
  { href: "/dashboard/projects", label: "Projects" },
  { href: "/dashboard/visits", label: "Visit requests" },
  { href: "/dashboard/enquiries", label: "General enquiries" },
];

const item =
  "flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-ink-muted hover:bg-sand hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:font-semibold aria-[current=page]:text-brand-strong";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="border-b border-line bg-surface lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-4 lg:block lg:px-5 lg:py-6">
          <div>
            <Link href="/dashboard" className="font-display text-lg font-semibold">{siteConfig.name}</Link>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">Developer dashboard</p>
          </div>
          <Link href="/" className="text-sm text-brand underline underline-offset-4 lg:mt-3 lg:inline-block">View site</Link>
        </div>
        <nav aria-label="Dashboard" className="overflow-x-auto px-2 pb-3 lg:px-3">
          <ul className="flex gap-1 lg:flex-col">
            {sections.map((s) => (
              <li key={s.href}>
                <NavLink href={s.href} exact={s.exact} className={item}>{s.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mx-4 mb-4 hidden rounded-lg border border-dashed border-warning/60 bg-warning-soft p-3 text-xs lg:block">
          Prototype — not access-controlled. Phase 2 restricts this area to developer accounts.
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8">
        {children}
      </main>
    </div>
  );
}
