import "server-only";

/** Server-only secrets. Never prefix these with NEXT_PUBLIC_. */
export function supabaseSecretKey(): string {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) {
    throw new Error("SUPABASE_SECRET_KEY is not set. It is required for this server-only operation.");
  }
  return key;
}
