import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  as,
  createPublishedProject,
  createTestDb,
  createUser,
  futureSlot,
  makeDeveloper,
  sqlState,
  type Db,
} from "./harness";

type Visit = {
  id: string;
  status: string;
  version: number;
  customer_id: string;
  preferred_start: string;
  appointment_start: string | null;
  project_name_snapshot: string;
};

let db: Db;
let dev: string;
let alice: string;
let bob: string;
let projectId: string;
let project2: string;
let project3: string;

const asUser = <T,>(id: string, fn: () => Promise<T>) => as(db, { role: "authenticated", userId: id }, fn);

async function requestVisit(customer: string, project: string, opts: { days?: number; time?: string; key?: string } = {}) {
  const slot = await futureSlot(db, opts.days ?? 5, opts.time ?? "11:00");
  return asUser(customer, async () => {
    const { rows } = await db.query<Visit>(
      "select * from public.request_visit($1, $2::date, $3::time, 'Alice', '+1 555 0101', 2, 'Hi', $4)",
      [project, slot.date, slot.time, opts.key ?? randomUUID()],
    );
    return rows[0];
  });
}

async function call(actor: string, sql: string, params: unknown[]) {
  return asUser(actor, async () => (await db.query<Visit>(sql, params)).rows[0]);
}

async function pendingProposalId(visitId: string) {
  const { rows } = await db.query<{ id: string }>(
    "select id from public.visit_proposals where visit_id = $1 and status = 'pending'",
    [visitId],
  );
  return rows[0]?.id;
}

beforeAll(async () => {
  db = await createTestDb();
  await db.query("update public.app_settings set developer_notification_emails = array['sales@example.com']");
  dev = await makeDeveloper(db, "dev@example.com");
  alice = await createUser(db, "alice@example.com");
  bob = await createUser(db, "bob@example.com");
  projectId = await createPublishedProject(db, dev, { slug: "p-one" });
  project2 = await createPublishedProject(db, dev, { slug: "p-two" });
  project3 = await createPublishedProject(db, dev, { slug: "p-three" });
});
afterAll(async () => {
  await db?.close();
});

describe("complete journey", () => {
  it("customer requests, developer confirms the requested time", async () => {
    const v = await requestVisit(alice, projectId);
    expect(v).toMatchObject({ status: "requested", customer_id: alice, appointment_start: null, version: 1 });

    const history = await asUser(alice, async () =>
      (await db.query("select event, to_status, actor_role from public.visit_status_history where visit_id = $1", [v.id])).rows,
    );
    expect(history).toEqual([{ event: "Visit requested", to_status: "requested", actor_role: "customer" }]);

    const outbox = await db.query("select recipient_kind, recipient_email, status from public.notification_outbox where entity_id = $1 order by recipient_kind", [v.id]);
    expect(outbox.rows).toEqual([
      { recipient_kind: "customer", recipient_email: "alice@example.com", status: "pending" },
      { recipient_kind: "developer", recipient_email: "sales@example.com", status: "pending" },
    ]);

    const confirmed = await call(dev, "select * from public.dev_confirm_visit($1, $2)", [v.id, v.version]);
    expect(confirmed.status).toBe("confirmed");
    expect(confirmed.appointment_start).toEqual(v.preferred_start);

    // Customer sees the confirmed state; cancels it.
    const cancelled = await call(alice, "select * from public.customer_cancel_visit($1, $2, 'Plans changed')", [v.id, confirmed.version]);
    expect(cancelled.status).toBe("cancelled");
  });

  it("a proposal only becomes the appointment when the customer accepts that proposal", async () => {
    const v = await requestVisit(alice, project2);
    const slot = await futureSlot(db, 6, "14:00");
    const proposed = await call(dev, "select * from public.dev_propose_time($1, $2, $3::date, $4::time, 'Try this?')", [v.id, v.version, slot.date, slot.time]);
    expect(proposed).toMatchObject({ status: "reschedule_proposed", appointment_start: null });

    expect(await asUser(alice, () => sqlState(db.query("select public.customer_respond_to_proposal($1, $2, $3, true)", [v.id, proposed.version, randomUUID()])))).toBe("RE423");

    const proposalId = await pendingProposalId(v.id);
    const accepted = await call(alice, "select * from public.customer_respond_to_proposal($1, $2, $3, true)", [v.id, proposed.version, proposalId]);
    expect(accepted.status).toBe("confirmed");
    expect(accepted.appointment_start).not.toBeNull();
    expect(new Date(accepted.appointment_start!).getTime()).not.toBe(new Date(v.preferred_start).getTime());
  });

  it("declining a proposal on a confirmed visit keeps the original appointment", async () => {
    const v = await requestVisit(alice, project3);
    const confirmed = await call(dev, "select * from public.dev_confirm_visit($1, $2)", [v.id, v.version]);
    const slot = await futureSlot(db, 7, "15:00");
    const proposed = await call(dev, "select * from public.dev_propose_time($1, $2, $3::date, $4::time, null)", [confirmed.id, confirmed.version, slot.date, slot.time]);
    expect(proposed.status).toBe("reschedule_proposed");
    expect(proposed.appointment_start).toEqual(confirmed.appointment_start);

    const declined = await call(alice, "select * from public.customer_respond_to_proposal($1, $2, $3, false)", [v.id, proposed.version, await pendingProposalId(v.id)]);
    expect(declined.status).toBe("confirmed");
    expect(declined.appointment_start).toEqual(confirmed.appointment_start);
  });

  it("declining a proposal with no appointment returns the request for review", async () => {
    const v = await requestVisit(bob, projectId);
    const slot = await futureSlot(db, 8);
    const proposed = await call(dev, "select * from public.dev_propose_time($1, $2, $3::date, $4::time, null)", [v.id, v.version, slot.date, slot.time]);
    const back = await call(bob, "select * from public.customer_respond_to_proposal($1, $2, $3, false)", [v.id, proposed.version, await pendingProposalId(v.id)]);
    expect(back).toMatchObject({ status: "requested", appointment_start: null });
    await call(bob, "select * from public.customer_cancel_visit($1, $2, null)", [v.id, back.version]);
  });
});

describe("customer change requests", () => {
  it("never silently replaces a confirmed appointment", async () => {
    const v = await requestVisit(bob, project2);
    const confirmed = await call(dev, "select * from public.dev_confirm_visit($1, $2)", [v.id, v.version]);
    const slot = await futureSlot(db, 9, "16:00");
    const changed = await call(bob, "select * from public.customer_request_change($1, $2, $3::date, $4::time, 'Travel')", [v.id, confirmed.version, slot.date, slot.time]);
    expect(changed.status).toBe("confirmed");
    expect(changed.appointment_start).toEqual(confirmed.appointment_start);
    expect(changed.version).toBe(confirmed.version + 1);

    // A second open change request is rejected.
    expect(await asUser(bob, () => sqlState(db.query("select public.customer_request_change($1, $2, $3::date, $4::time, null)", [v.id, changed.version, slot.date, slot.time])))).toBe("RE423");

    // Developer keeps the original.
    const kept = await call(dev, "select * from public.dev_reject_change($1, $2, 'Fully booked')", [v.id, changed.version]);
    expect(kept.appointment_start).toEqual(confirmed.appointment_start);

    // New request, developer accepts it this time.
    const again = await call(bob, "select * from public.customer_request_change($1, $2, $3::date, $4::time, null)", [v.id, kept.version, slot.date, slot.time]);
    const moved = await call(dev, "select * from public.dev_confirm_change($1, $2)", [v.id, again.version]);
    expect(moved.status).toBe("confirmed");
    expect(moved.appointment_start).not.toEqual(confirmed.appointment_start);
  });

  it("updates the preference directly while a request is still unconfirmed", async () => {
    const v = await requestVisit(bob, project3, { days: 10 });
    const slot = await futureSlot(db, 11, "10:30");
    const changed = await call(bob, "select * from public.customer_request_change($1, $2, $3::date, $4::time, null)", [v.id, v.version, slot.date, slot.time]);
    expect(changed.status).toBe("requested");
    expect(changed.preferred_start).not.toEqual(v.preferred_start);
  });
});

describe("isolation and direct access", () => {
  it("customer B cannot read or modify customer A's requests", async () => {
    const [aVisit] = (await db.query<Visit>("select * from public.visit_requests where customer_id = $1 limit 1", [alice])).rows;
    await asUser(bob, async () => {
      expect((await db.query("select id from public.visit_requests where customer_id = $1", [alice])).rows).toEqual([]);
      expect((await db.query("select id from public.visit_status_history where visit_id = $1", [aVisit.id])).rows).toEqual([]);
      expect((await db.query("select id from public.visit_proposals where visit_id = $1", [aVisit.id])).rows).toEqual([]);
      expect(await sqlState(db.query("select public.customer_cancel_visit($1, $2, null)", [aVisit.id, aVisit.version]))).toBe("RE404");
    });
  });

  it("customers have no direct write access to visit tables", async () => {
    const [mine] = (await db.query<Visit>("select * from public.visit_requests where customer_id = $1 limit 1", [alice])).rows;
    await asUser(alice, async () => {
      expect(await sqlState(db.query("update public.visit_requests set status = 'confirmed' where id = $1", [mine.id]))).toBe("42501");
      expect(await sqlState(db.query("delete from public.visit_requests where id = $1", [mine.id]))).toBe("42501");
      expect(await sqlState(db.query(
        `insert into public.visit_requests (project_id, project_name_snapshot, customer_id, contact_name, contact_phone, contact_email, preferred_start, preferred_end, idempotency_key)
         values ($1, 'x', $2, 'x', '12345', 'x@example.com', now() + interval '2 days', now() + interval '2 days 30 minutes', gen_random_uuid())`,
        [projectId, alice],
      ))).toBe("42501");
      expect(await sqlState(db.query("insert into public.visit_status_history (visit_id, event, to_status, actor_role) values ($1, 'x', 'confirmed', 'developer_admin')", [mine.id]))).toBe("42501");
    });
  });

  it("customers cannot call developer operations", async () => {
    const v = await requestVisit(alice, projectId, { days: 12 });
    const slot = await futureSlot(db, 13);
    await asUser(alice, async () => {
      for (const [sql, params] of [
        ["select public.dev_confirm_visit($1, $2)", [v.id, v.version]],
        ["select public.dev_decline_visit($1, $2, 'no')", [v.id, v.version]],
        ["select public.dev_cancel_visit($1, $2, null)", [v.id, v.version]],
        ["select public.dev_complete_visit($1, $2)", [v.id, v.version]],
        ["select public.dev_propose_time($1, $2, $3::date, $4::time, null)", [v.id, v.version, slot.date, slot.time]],
      ] as const) {
        expect(await sqlState(db.query(sql, [...params]))).toBe("RE403");
      }
    });
  });

  it("keeps staff notes away from customers at the data layer", async () => {
    const [v] = (await db.query<Visit>("select * from public.visit_requests where customer_id = $1 limit 1", [alice])).rows;
    await asUser(dev, () => db.query("insert into public.visit_staff_notes (visit_id, body) values ($1, 'VIP — offer upgrade')", [v.id]));
    await asUser(alice, async () => {
      expect((await db.query("select * from public.visit_staff_notes")).rows).toEqual([]);
      expect(await sqlState(db.query("insert into public.visit_staff_notes (visit_id, body) values ($1, 'x')", [v.id]))).toBe("42501");
    });
    const { rows } = await asUser(dev, () => db.query("select body from public.visit_staff_notes where visit_id = $1", [v.id]));
    expect(rows).toEqual([{ body: "VIP — offer upgrade" }]);
  });

  it("anon cannot call visit RPCs", async () => {
    expect(await as(db, { role: "anon" }, () => sqlState(db.query("select public.request_visit(gen_random_uuid(), current_date, '11:00', 'a', '12345', 1, null, gen_random_uuid())")))).toBe("42501");
  });
});

describe("request validation", () => {
  it("requires a verified email, a customer role and a published project accepting visits", async () => {
    const unverified = await createUser(db, "unverified@example.com", { confirmed: false });
    const draft = await createPublishedProject(db, dev, { slug: "draft-x", status: "draft" });
    const closed = await createPublishedProject(db, dev, { slug: "closed-x", acceptingVisits: false });
    const slot = await futureSlot(db, 5);
    const req = (who: string, project: string) =>
      asUser(who, () => sqlState(db.query("select public.request_visit($1, $2::date, $3::time, 'N', '12345', 1, null, gen_random_uuid())", [project, slot.date, slot.time])));
    expect(await req(unverified, projectId)).toBe("RE403");
    expect(await req(dev, projectId)).toBe("RE403");
    expect(await req(alice, draft)).toBe("RE422");
    expect(await req(alice, closed)).toBe("RE422");
  });

  it("rejects past, too-soon, out-of-hours and misaligned times", async () => {
    const carol = await createUser(db, "carol@example.com");
    const tryAt = (days: number, time: string) =>
      futureSlot(db, days, time).then((s) =>
        asUser(carol, () => sqlState(db.query("select public.request_visit($1, $2::date, $3::time, 'C', '12345', 1, null, gen_random_uuid())", [projectId, s.date, s.time]))),
      );
    expect(await tryAt(-1, "11:00")).toBe("RE422"); // past
    expect(await tryAt(0, "17:30")).toBe("RE422"); // inside 24h lead time
    expect(await tryAt(5, "08:00")).toBe("RE422"); // before visiting hours
    expect(await tryAt(5, "11:10")).toBe("RE422"); // not on a 30-minute slot
    expect(await tryAt(400, "11:00")).toBe("RE422"); // beyond max days ahead
  });
});

describe("duplicates and conflicts", () => {
  it("returns the original request when the same submission is replayed", async () => {
    const dave = await createUser(db, "dave@example.com");
    const key = randomUUID();
    const first = await requestVisit(dave, projectId, { key });
    const second = await requestVisit(dave, projectId, { key });
    expect(second.id).toBe(first.id);
    const { rows } = await db.query("select count(*)::int as n from public.visit_requests where customer_id = $1", [dave]);
    expect(rows[0]).toEqual({ n: 1 });
    // A different submission for the same project while one is active is refused.
    expect(await sqlState(requestVisit(dave, projectId))).toBe("RE424");
  });

  it("rejects updates based on a stale version (two dashboard tabs)", async () => {
    const erin = await createUser(db, "erin@example.com");
    const v = await requestVisit(erin, projectId);
    const slot = await futureSlot(db, 6, "12:00");
    // Tab 1 proposes a time…
    await call(dev, "select * from public.dev_propose_time($1, $2, $3::date, $4::time, null)", [v.id, v.version, slot.date, slot.time]);
    // …tab 2, still showing version 1, tries to confirm.
    expect(await asUser(dev, () => sqlState(db.query("select public.dev_confirm_visit($1, $2)", [v.id, v.version])))).toBe("RE409");
  });
});

describe("invalid transitions", () => {
  it("rejects actions that the workflow does not allow", async () => {
    const frank = await createUser(db, "frank@example.com");
    const v = await requestVisit(frank, projectId);
    const confirmed = await call(dev, "select * from public.dev_confirm_visit($1, $2)", [v.id, v.version]);

    await asUser(dev, async () => {
      expect(await sqlState(db.query("select public.dev_confirm_visit($1, $2)", [v.id, confirmed.version]))).toBe("RE423");
      expect(await sqlState(db.query("select public.dev_complete_visit($1, $2)", [v.id, confirmed.version]))).toBe("RE423"); // future appointment
      expect(await sqlState(db.query("select public.dev_decline_visit($1, $2, 'no')", [v.id, confirmed.version]))).toBe("RE423");
      expect(await sqlState(db.query("select public.dev_confirm_change($1, $2)", [v.id, confirmed.version]))).toBe("RE423");
    });
    await asUser(frank, async () => {
      expect(await sqlState(db.query("select public.customer_respond_to_proposal($1, $2, gen_random_uuid(), true)", [v.id, confirmed.version]))).toBe("RE423");
    });

    // Move the appointment into the past (as superuser) to allow completion.
    await db.query("update public.visit_requests set appointment_start = now() - interval '1 hour', appointment_end = now() - interval '30 minutes' where id = $1", [v.id]);
    const current = (await db.query<Visit>("select * from public.visit_requests where id = $1", [v.id])).rows[0];
    const completed = await call(dev, "select * from public.dev_complete_visit($1, $2)", [v.id, current.version]);
    expect(completed.status).toBe("completed");

    // Terminal: nothing else is allowed.
    expect(await asUser(frank, () => sqlState(db.query("select public.customer_cancel_visit($1, $2, null)", [v.id, completed.version])))).toBe("RE423");
    expect(await asUser(dev, () => sqlState(db.query("select public.dev_cancel_visit($1, $2, null)", [v.id, completed.version])))).toBe("RE423");
  });

  it("requires a message when declining", async () => {
    const gina = await createUser(db, "gina@example.com");
    const v = await requestVisit(gina, projectId);
    expect(await asUser(dev, () => sqlState(db.query("select public.dev_decline_visit($1, $2, '  ')", [v.id, v.version])))).toBe("RE422");
    const declined = await call(dev, "select * from public.dev_decline_visit($1, $2, 'Closed that week')", [v.id, v.version]);
    expect(declined.status).toBe("declined");
  });
});

describe("archiving and reliability", () => {
  it("preserves visit history when a project is archived", async () => {
    const hal = await createUser(db, "hal@example.com");
    const v = await requestVisit(hal, project3, { days: 14 });
    await asUser(dev, () => db.query("update public.projects set publication_status = 'archived' where id = $1", [project3]));
    const mine = await asUser(hal, async () => (await db.query<Visit>("select * from public.visit_requests where id = $1", [v.id])).rows);
    expect(mine).toHaveLength(1);
    expect(mine[0].project_name_snapshot).toBe("Project p-three");
    // The project itself is no longer public, and takes no new requests.
    expect(await as(db, { role: "anon" }, async () => (await db.query("select id from public.projects where id = $1", [project3])).rows)).toEqual([]);
    const ivy = await createUser(db, "ivy@example.com");
    expect(await sqlState(requestVisit(ivy, project3))).toBe("RE422");
  });

  it("saves the request even when no notification recipients are configured", async () => {
    await db.query("update public.app_settings set developer_notification_emails = '{}'");
    const jo = await createUser(db, "jo@example.com");
    const v = await requestVisit(jo, project2);
    expect(v.status).toBe("requested");
    const { rows } = await db.query("select recipient_kind from public.notification_outbox where entity_id = $1", [v.id]);
    expect(rows).toEqual([{ recipient_kind: "customer" }]);
  });
});
