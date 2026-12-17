/**
 * PGlite test harness: a fresh in-memory Postgres with the Supabase shim and
 * every migration in supabase/migrations applied in order.
 *
 * Statements run as the superuser unless wrapped in as(), which switches to the
 * API role and sets JWT claims exactly like PostgREST does.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const root = join(__dirname, "..", "..");

export type Db = PGlite;
export type Actor = { role: "anon" } | { role: "authenticated"; userId: string } | { role: "service_role" };

export async function createTestDb(): Promise<Db> {
  const db = await PGlite.create();
  await db.exec(readFileSync(join(__dirname, "supabase-shim.sql"), "utf8"));
  const dir = join(root, "supabase", "migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    try {
      await db.exec(readFileSync(join(dir, file), "utf8"));
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${(error as Error).message}`);
    }
  }
  return db;
}

/** Runs `fn` as an API role, then always returns to the superuser. */
export async function as<T>(db: Db, actor: Actor, fn: () => Promise<T>): Promise<T> {
  const claims =
    actor.role === "authenticated" ? { sub: actor.userId, role: "authenticated" } : { role: actor.role };
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(claims)]);
  await db.exec(`set role ${actor.role}`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claims', '', false)");
  }
}

export async function createUser(
  db: Db,
  email: string,
  opts: { confirmed?: boolean; meta?: Record<string, unknown> } = {},
): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into auth.users (email, email_confirmed_at, raw_user_meta_data)
     values ($1, case when $2 then now() else null end, $3) returning id`,
    [email, opts.confirmed ?? true, JSON.stringify(opts.meta ?? {})],
  );
  return rows[0].id;
}

export async function makeDeveloper(db: Db, email: string): Promise<string> {
  const id = await createUser(db, email);
  await as(db, { role: "service_role" }, () =>
    db.query("select public.admin_set_developer_admin($1, true)", [email]),
  );
  return id;
}

/** Inserts a published project (as a developer) and returns its id. */
export async function createPublishedProject(
  db: Db,
  developerId: string,
  opts: { slug: string; acceptingVisits?: boolean; status?: "published" | "draft" },
): Promise<string> {
  return as(db, { role: "authenticated", userId: developerId }, async () => {
    const { rows } = await db.query<{ id: string }>(
      `insert into public.projects (slug, name, city, locality, overview, publication_status, accepting_visits)
       values ($1, $2, 'Test City', 'Test Locality', 'Overview', $3, $4) returning id`,
      [opts.slug, `Project ${opts.slug}`, opts.status ?? "published", opts.acceptingVisits ?? true],
    );
    return rows[0].id;
  });
}

/** A future visiting-hours slot in the business timezone, as {date, time}. */
export async function futureSlot(db: Db, daysAhead = 5, time = "11:00") {
  const { rows } = await db.query<{ d: string }>(
    `select to_char((now() at time zone s.business_timezone)::date + $1::int, 'YYYY-MM-DD') as d
     from public.app_settings s where s.id`,
    [daysAhead],
  );
  return { date: rows[0].d, time };
}

/** Resolves to the SQLSTATE of a rejected query (or "ok" if it succeeded). */
export async function sqlState(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return "ok";
  } catch (error) {
    return (error as { code?: string }).code ?? "unknown";
  }
}
