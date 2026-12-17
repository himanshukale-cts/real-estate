import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { supabaseSecretKey } from "@/lib/env.server";

/**
 * Privileged client (bypasses RLS). Use ONLY for the few server-side
 * operations that need it — enquiry insertion after validation, the
 * notification worker — and never with user-supplied identifiers for
 * authorization decisions.
 */
export function createSupabaseAdminClient() {
  return createClient(publicEnv.supabaseUrl, supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
