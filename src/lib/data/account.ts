import "server-only";
/**
 * Customer read model. Every function checks the session itself — callers
 * can't pass a customer id, and RLS re-checks ownership in the database.
 *
 * - Profile: LIVE (Supabase, RLS: own row only).
 * - Visits: SAMPLE DATA until Phase 4 connects `visit_requests`.
 */
import { DEMO_CUSTOMER, DEMO_VISITS } from "@/demo/visits";
import { requireCustomer } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { VisitRequest } from "@/lib/visits/types";

export type ContactMethod = "email" | "phone" | "whatsapp";

export type MyProfile = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  preferredContact: ContactMethod;
};

export async function getMyProfile(nextPath = "/account/profile"): Promise<MyProfile> {
  const user = await requireCustomer(nextPath);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, phone, preferred_contact")
    .eq("id", user.id)
    .maybeSingle<{ full_name: string; phone: string | null; preferred_contact: ContactMethod }>();
  if (error) throw new Error("Could not load your profile.");
  return {
    id: user.id,
    email: user.email,
    fullName: data?.full_name ?? "",
    phone: data?.phone ?? "",
    preferredContact: data?.preferred_contact ?? "email",
  };
}

/** SAMPLE DATA (Phase 4 replaces with an RLS query on the session user). */
export async function getMyVisits(): Promise<VisitRequest[]> {
  await requireCustomer("/account/visits");
  return DEMO_VISITS.filter((v) => v.customerId === DEMO_CUSTOMER.id).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export async function getMyVisit(id: string): Promise<VisitRequest | null> {
  await requireCustomer(`/account/visits/${encodeURIComponent(id)}`);
  return (await getMyVisits()).find((v) => v.id === id) ?? null;
}
