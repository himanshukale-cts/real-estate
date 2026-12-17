import { Suspense } from "react";
import { NavLink } from "@/components/ui/nav-link";
import { requireCustomer } from "@/lib/auth/session";

const tab =
  "inline-flex min-h-11 items-center border-b-2 border-transparent px-1 text-ink-muted hover:text-ink aria-[current=page]:border-brand aria-[current=page]:font-semibold aria-[current=page]:text-ink";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">My account</h1>
      <nav aria-label="Account" className="mt-4 border-b border-line">
        <ul className="flex gap-6">
          <li><NavLink href="/account/visits" className={tab}>My visits</NavLink></li>
          <li><NavLink href="/account/profile" className={tab}>Profile</NavLink></li>
        </ul>
      </nav>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-2xl bg-sand" aria-hidden="true" />}>
        <CustomerOnly>{children}</CustomerOnly>
      </Suspense>
    </div>
  );
}

/**
 * Renders the account area only for a verified customer. Each data function
 * repeats the check, and RLS enforces ownership in the database.
 */
async function CustomerOnly({ children }: { children: React.ReactNode }) {
  await requireCustomer("/account");
  return <div className="pt-8">{children}</div>;
}
