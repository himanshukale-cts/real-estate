import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type Db } from "./harness";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
afterAll(async () => {
  await db?.close();
});

describe("migrations", () => {
  it("apply cleanly and enable RLS on every public table", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' order by c.relname`,
    );
    expect(rows.length).toBeGreaterThan(10);
    expect(rows.filter((r) => !r.relrowsecurity).map((r) => r.relname)).toEqual([]);
  });

  it("pins search_path on every SECURITY DEFINER function", async () => {
    const { rows } = await db.query<{ name: string }>(
      `select n.nspname || '.' || p.proname as name from pg_proc p
       join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private') and p.prosecdef
         and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`,
    );
    expect(rows).toEqual([]);
  });

  it("does not let anon or authenticated execute privileged or internal functions", async () => {
    const { rows } = await db.query<{ fn: string; role: string }>(
      `select n.nspname || '.' || p.proname as fn, r.rolname as role
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       cross join (values ('anon'), ('authenticated')) as r(rolname)
       where n.nspname in ('public', 'private')
         and has_function_privilege(r.rolname, p.oid, 'execute')
       order by 1, 2`,
    );
    const allowed = new Set([
      // RLS helpers used inside policies
      "private.current_app_role:anon",
      "private.current_app_role:authenticated",
      "private.is_developer_admin:anon",
      "private.is_developer_admin:authenticated",
      "private.owns_visit:authenticated",
      "private.project_is_public:anon",
      "private.project_is_public:authenticated",
      "private.media_object_is_public:anon",
      "private.media_object_is_public:authenticated",
      // public settings
      "public.get_public_settings:anon",
      "public.get_public_settings:authenticated",
      // RPCs that re-check the caller's role and ownership
      ...[
        "request_visit", "customer_cancel_visit", "customer_request_change", "customer_respond_to_proposal",
        "dev_confirm_visit", "dev_propose_time", "dev_decline_visit", "dev_cancel_visit", "dev_complete_visit",
        "dev_confirm_change", "dev_reject_change", "dev_set_enquiry_status",
      ].map((f) => `public.${f}:authenticated`),
    ]);
    const unexpected = rows.map((r) => `${r.fn}:${r.role}`).filter((k) => !allowed.has(k));
    expect(unexpected).toEqual([]);
  });
});
