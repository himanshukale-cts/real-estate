import { NavLink } from "@/components/ui/nav-link";

const tab =
  "inline-flex min-h-11 items-center border-b-2 border-transparent px-1 text-ink-muted hover:text-ink aria-[current=page]:border-brand aria-[current=page]:font-semibold aria-[current=page]:text-ink";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="mb-4 rounded-lg border border-dashed border-warning/60 bg-warning-soft px-4 py-2 text-sm">
        Prototype account — shown as a sample customer. In the live site only the signed-in customer&apos;s own
        records are visible.
      </p>
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">My account</h1>
      <nav aria-label="Account" className="mt-4 border-b border-line">
        <ul className="flex gap-6">
          <li><NavLink href="/account/visits" className={tab}>My visits</NavLink></li>
          <li><NavLink href="/account/profile" className={tab}>Profile</NavLink></li>
        </ul>
      </nav>
      <div className="pt-8">{children}</div>
    </div>
  );
}
