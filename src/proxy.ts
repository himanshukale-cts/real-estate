import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { loginUrl } from "@/lib/auth/redirects";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

/**
 * Runs before matched requests:
 *  1. refreshes the Supabase session cookie (once per navigation);
 *  2. optimistic redirect to sign-in for protected paths without a session.
 *
 * This is NOT the authorization boundary: layouts, the data access layer,
 * Server Actions and database RLS all re-check the user and role.
 */
const CUSTOMER_PATHS = [/^\/account(\/|$)/, /^\/projects\/[^/]+\/visit\/?$/];
const DEVELOPER_PATHS = [/^\/dashboard(\/|$)/];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return response;

  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        // Responses that set auth cookies must never be cached by a CDN.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Validates the JWT and refreshes it when needed. Do not add logic between
  // client creation and this call.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  const { pathname, search } = request.nextUrl;
  const portal = DEVELOPER_PATHS.some((r) => r.test(pathname))
    ? "developer"
    : CUSTOMER_PATHS.some((r) => r.test(pathname))
      ? "customer"
      : null;

  if (portal && !signedIn) {
    const redirect = NextResponse.redirect(new URL(loginUrl(`${pathname}${search}`, portal), request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and image optimisation.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};
