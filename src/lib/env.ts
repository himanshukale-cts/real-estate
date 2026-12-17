/**
 * Public configuration (safe for the browser). Secrets live in env.server.ts.
 * When Supabase is not configured, auth features report "not configured"
 * instead of pretending to work — there is no fallback or bypass.
 */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
};

export function isSupabaseConfigured() {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabasePublishableKey);
}

export const NOT_CONFIGURED_MESSAGE =
  "Sign-in isn't available yet: the authentication service has not been configured for this environment.";
