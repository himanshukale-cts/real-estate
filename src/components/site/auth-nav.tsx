import Link from "next/link";
import { signOutAction } from "@/app/(auth)/actions";
import { NavLink } from "@/components/ui/nav-link";
import { getCurrentUser } from "@/lib/auth/session";

const signInClass =
  "ml-2 inline-flex min-h-11 items-center rounded-lg border border-line-strong px-4 font-medium text-ink hover:bg-sand";
const mobileSignInClass = "rounded-md px-3 py-3 font-medium text-brand hover:bg-brand-soft";

/** The signed-out header links: also the Suspense fallback while the session loads. */
export function SignedOutNav({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <Link href="/login" className={variant === "desktop" ? signInClass : mobileSignInClass}>
      Sign in
    </Link>
  );
}

/** Session-aware header links. The role comes from the server, never the client. */
export async function AuthNav({ variant, navLinkClass }: { variant: "desktop" | "mobile"; navLinkClass: string }) {
  const user = await getCurrentUser();
  if (!user) return <SignedOutNav variant={variant} />;

  const home =
    user.role === "developer_admin"
      ? { href: "/dashboard", label: "Dashboard" }
      : { href: "/account/visits", label: "My visits" };
  const pad = variant === "mobile" ? " py-3" : "";

  return (
    <>
      <NavLink href={home.href} className={navLinkClass + pad}>
        {home.label}
      </NavLink>
      <form action={signOutAction} className={variant === "desktop" ? "ml-2" : undefined}>
        <button
          type="submit"
          className={variant === "desktop" ? signInClass.replace("ml-2 ", "") : `${mobileSignInClass} w-full text-left`}
        >
          Sign out
        </button>
      </form>
    </>
  );
}
