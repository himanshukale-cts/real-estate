import Link from "next/link";
import { Suspense } from "react";
import { ActiveNavLink } from "./active-nav-link";

/**
 * Navigation link with `aria-current="page"` styling. The pathname read is
 * isolated in a client leaf behind Suspense (required by Cache Components);
 * the fallback is the same link without the active state, so the static
 * shell always contains working navigation.
 */
export function NavLink({
  href,
  children,
  className,
  exact = false,
}: {
  href: string;
  children: React.ReactNode;
  className: string;
  exact?: boolean;
}) {
  return (
    <Suspense
      fallback={
        <Link href={href} className={className}>
          {children}
        </Link>
      }
    >
      <ActiveNavLink href={href} className={className} exact={exact}>
        {children}
      </ActiveNavLink>
    </Suspense>
  );
}
