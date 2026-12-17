/**
 * Return-destination handling. `next` values come from URLs, forms and email
 * links, so they are untrusted: only same-origin paths the user's role may
 * visit are honoured. Everything else falls back to the role's home.
 */
export type AppRole = "customer" | "developer_admin";

const MAX_LENGTH = 512;

const ROLE_HOME: Record<AppRole, string> = {
  customer: "/account/visits",
  developer_admin: "/dashboard",
};

const ROLE_PREFIXES: Record<AppRole, string[]> = {
  customer: ["/account", "/projects"],
  developer_admin: ["/dashboard"],
};

/** Returns a same-origin path (with query/hash) or null. Accepts relative paths or same-origin absolute URLs. */
export function safeNextPath(raw: unknown, siteOrigin: string): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > MAX_LENGTH) return null;
  // Control characters and backslashes are never legitimate here.
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;
  // Protocol-relative ("//evil.com") is a classic open-redirect vector.
  if (value.startsWith("//")) return null;

  let origin: URL;
  let url: URL;
  try {
    origin = new URL(siteOrigin);
    url = new URL(value, origin);
  } catch {
    return null;
  }
  if (url.origin !== origin.origin) return null;
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

function matchesPrefix(path: string, prefix: string) {
  const pathname = path.split(/[?#]/)[0];
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isAllowedForRole(path: string, role: AppRole) {
  return ROLE_PREFIXES[role].some((p) => matchesPrefix(path, p));
}

/** Where to send a user after sign-in, given an untrusted `next`. */
export function landingPath(role: AppRole, rawNext: unknown, siteOrigin: string): string {
  const next = safeNextPath(rawNext, siteOrigin);
  return next && isAllowedForRole(next, role) ? next : ROLE_HOME[role];
}

export function roleHome(role: AppRole) {
  return ROLE_HOME[role];
}

/** Builds /login?next=… (or the developer login) for a protected path. */
export function loginUrl(nextPath: string, portal: "customer" | "developer" = "customer") {
  const base = portal === "developer" ? "/developer/login" : "/login";
  return `${base}?next=${encodeURIComponent(nextPath)}`;
}
