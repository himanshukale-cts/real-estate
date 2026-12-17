import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/(auth)/actions";
import { NavLink } from "@/components/ui/nav-link";
import { getCurrentUser, requireDeveloperAdmin } from "@/lib/auth/session";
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
        <div className="mx-4 mb-4">
          <Suspense fallback={null}>
            <StaffIdentity />
          </Suspense>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8">
        <p className="mb-6 rounded-lg border border-dashed border-warning/60 bg-warning-soft px-4 py-2 text-sm">
          Sign-in and access control are live. Projects, visit requests and enquiries shown here are still{" "}
          <strong>sample data</strong>, and changes aren&apos;t saved yet.
        </p>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sand" aria-hidden="true" />}>
          <DeveloperOnly>{children}</DeveloperOnly>
        </Suspense>
      </main>
    </div>
  );
}

/** Each dashboard data function repeats this check; RLS enforces it again. */
async function DeveloperOnly({ children }: { children: React.ReactNode }) {
  await requireDeveloperAdmin();
  return <>{children}</>;
}

async function StaffIdentity() {
  const user = await getCurrentUser();
  if (user?.role !== "developer_admin") return null;
  return (
    <div className="space-y-2 rounded-lg border border-line p-3 text-xs">
      <p className="truncate text-ink-muted" title={user.email}>Signed in as {user.email}</p>
      <form action={signOutAction}>
        <button type="submit" className="min-h-9 font-medium text-brand underline underline-offset-4">Sign out</button>
      </form>
    </div>
  );
}
