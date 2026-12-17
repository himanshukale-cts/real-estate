import "server-only";
/**
 * Customer read model.
 *
 * PHASE 1 SOURCE: sample data for a fixed sample customer — there is no
 * authentication yet. Phase 2/4 replaces this with the session user
 * (`supabase.auth.getUser()`) and RLS-restricted queries; the customer id is
 * never taken from the browser.
 */
import { DEMO_CUSTOMER, DEMO_VISITS } from "@/demo/visits";
import type { VisitRequest } from "@/lib/visits/types";

export async function getCurrentCustomer() {
  return DEMO_CUSTOMER;
}

export async function getMyVisits(): Promise<VisitRequest[]> {
  const me = await getCurrentCustomer();
  return DEMO_VISITS.filter((v) => v.customerId === me.id).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export async function getMyVisit(id: string): Promise<VisitRequest | null> {
  return (await getMyVisits()).find((v) => v.id === id) ?? null;
}
