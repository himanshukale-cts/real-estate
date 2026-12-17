import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb, createUser, sqlState, type Db } from "./harness";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
afterAll(async () => {
  await db?.close();
});

const roleOf = async (id: string) =>
  (await db.query<{ role: string }>("select role from public.user_roles where user_id = $1", [id])).rows[0]?.role;

describe("signup and roles", () => {
  it("makes every new user a customer, ignoring role fields in user-editable metadata", async () => {
    const id = await createUser(db, "sneaky@example.com", {
      meta: { full_name: "Sneaky", role: "developer_admin", app_role: "developer_admin", is_admin: true },
    });
    expect(await roleOf(id)).toBe("customer");
    const { rows } = await db.query("select full_name from public.profiles where id = $1", [id]);
    expect(rows[0]).toEqual({ full_name: "Sneaky" });
  });

  it("does not let a customer grant themselves a role", async () => {
    const id = await createUser(db, "climber@example.com");
    const asMe = <T,>(fn: () => Promise<T>) => as(db, { role: "authenticated", userId: id }, fn);

    expect(await asMe(() => sqlState(db.query("update public.user_roles set role = 'developer_admin' where user_id = $1", [id])))).toBe("42501");
    expect(await asMe(() => sqlState(db.query("insert into public.user_roles (user_id, role) values ($1, 'developer_admin')", [id])))).toBe("42501");
    expect(await asMe(() => sqlState(db.query("delete from public.user_roles where user_id = $1", [id])))).toBe("42501");
    expect(await asMe(() => sqlState(db.query("select public.admin_set_developer_admin('climber@example.com', true)")))).toBe("42501");
    expect(await roleOf(id)).toBe("customer");
  });

  it("does not let anon call the provisioning function", async () => {
    expect(await as(db, { role: "anon" }, () => sqlState(db.query("select public.admin_set_developer_admin('x@example.com')")))).toBe("42501");
  });

  it("lets the trusted provisioning path grant and revoke developer access", async () => {
    const id = await createUser(db, "staff@example.com");
    await as(db, { role: "service_role" }, () => db.query("select public.admin_set_developer_admin('STAFF@example.com', true)"));
    expect(await roleOf(id)).toBe("developer_admin");
    await as(db, { role: "service_role" }, () => db.query("select public.admin_set_developer_admin('staff@example.com', false)"));
    expect(await roleOf(id)).toBe("customer");
  });

  it("refuses to grant developer access to an unconfirmed email", async () => {
    await createUser(db, "unconfirmed@example.com", { confirmed: false });
    expect(await as(db, { role: "service_role" }, () => sqlState(db.query("select public.admin_set_developer_admin('unconfirmed@example.com')")))).toBe("RE422");
  });
});

describe("profiles", () => {
  it("lets customers edit only their own name, phone and contact preference", async () => {
    const a = await createUser(db, "pa@example.com", { meta: { full_name: "A" } });
    const b = await createUser(db, "pb@example.com", { meta: { full_name: "B" } });
    await as(db, { role: "authenticated", userId: a }, async () => {
      await db.query("update public.profiles set full_name = 'A2', phone = '+1 555 0100' where id = $1", [a]);
      // Another customer's row: RLS filters it out (no error, no rows changed).
      const res = await db.query("update public.profiles set full_name = 'hacked' where id = $1", [b]);
      expect(res.affectedRows).toBe(0);
      // Columns outside the grant are rejected.
      expect(await sqlState(db.query("update public.profiles set id = gen_random_uuid() where id = $1", [a]))).toBe("42501");
      expect(await sqlState(db.query("update public.profiles set created_at = now() where id = $1", [a]))).toBe("42501");
      // Cannot read other profiles.
      const { rows } = await db.query("select id from public.profiles");
      expect(rows).toEqual([{ id: a }]);
    });
    const { rows } = await db.query("select full_name from public.profiles where id = $1", [b]);
    expect(rows[0]).toEqual({ full_name: "B" });
  });
});

describe("settings", () => {
  it("exposes public scheduling settings but hides notification recipients", async () => {
    await db.query("update public.app_settings set developer_notification_emails = array['sales@example.com']");
    await as(db, { role: "anon" }, async () => {
      const { rows } = await db.query<Record<string, unknown>>("select * from public.get_public_settings()");
      expect(rows[0]).toHaveProperty("business_timezone");
      expect(rows[0]).not.toHaveProperty("developer_notification_emails");
      expect(await sqlState(db.query("select * from public.app_settings"))).toBe("42501");
    });
    const customer = await createUser(db, "settings@example.com");
    await as(db, { role: "authenticated", userId: customer }, async () => {
      expect((await db.query("select * from public.app_settings")).rows).toEqual([]);
    });
  });

  it("rejects an invalid business timezone", async () => {
    expect(await sqlState(db.query("update public.app_settings set business_timezone = 'Mars/Olympus'"))).toBe("RE422");
  });
});
