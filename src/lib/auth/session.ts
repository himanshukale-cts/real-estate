import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginUrl, roleHome, type AppRole } from "./redirects";

export type CurrentUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  role: AppRole;
};

/**
 * The signed-in user, or null. Verified with the auth server (getUser), and
 * the role is read from the protected user_roles table on every request —
 * never from metadata, cookies or the URL. Memoised per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Always request-time, even when Supabase is unconfigured, so an auth
  // decision is never baked into a prerendered page.
  await connection();
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle<{ role: AppRole }>();

  return {
    id: data.user.id,
    email: data.user.email ?? "",
    emailVerified: Boolean(data.user.email_confirmed_at),
    // A missing role row means "no privileges", never "admin".
    role: roleRow?.role ?? "customer",
  };
});

/** Any signed-in user, or redirect to sign-in (returning to `nextPath`). */
export async function requireUser(nextPath: string, portal: "customer" | "developer" = "customer") {
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl(nextPath, portal));
  return user;
}

/** A signed-in customer with a verified email. Developers are sent to their dashboard. */
export async function requireCustomer(nextPath: string) {
  const user = await requireUser(nextPath, "customer");
  if (user.role !== "customer") redirect(roleHome(user.role));
  if (!user.emailVerified) redirect("/auth/check-email");
  return user;
}

/** A signed-in developer_admin. Customers are sent to their own account area. */
export async function requireDeveloperAdmin(nextPath = "/dashboard") {
  const user = await requireUser(nextPath, "developer");
  if (user.role !== "developer_admin") redirect(`${roleHome(user.role)}?notice=no-developer-access`);
  return user;
}

/**
 * For Server Actions: returns the user or null (actions return an error state
 * rather than redirecting mid-form).
 */
export async function currentUserForAction(): Promise<CurrentUser | null> {
  return getCurrentUser();
}
