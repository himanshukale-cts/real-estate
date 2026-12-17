import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, createPublishedProject, createTestDb, createUser, makeDeveloper, sqlState, type Db } from "./harness";

let db: Db;
let dev: string;
let customer: string;
let publishedId: string;
let draftId: string;

beforeAll(async () => {
  db = await createTestDb();
  dev = await makeDeveloper(db, "dev@example.com");
  customer = await createUser(db, "cust@example.com");
  publishedId = await createPublishedProject(db, dev, { slug: "live-one" });
  draftId = await createPublishedProject(db, dev, { slug: "secret-draft", status: "draft" });
  await as(db, { role: "authenticated", userId: dev }, async () => {
    for (const id of [publishedId, draftId]) {
      await db.query(
        "insert into public.project_configurations (project_id, label, bedrooms) values ($1, '2 bedroom', 2)",
        [id],
      );
      await db.query(
        `insert into public.project_media (project_id, kind, bucket, path, mime_type, size_bytes)
         values ($1::uuid, 'gallery', 'project-images', $2, 'image/webp', 1000)`,
        [id, `${id}/a.webp`],
      );
    }
  });
  await db.query(
    `insert into storage.objects (bucket_id, name) values ('project-images', $1), ('project-images', $2)`,
    [`${publishedId}/a.webp`, `${draftId}/a.webp`],
  );
});
afterAll(async () => {
  await db?.close();
});

describe("public project visibility", () => {
  for (const actor of ["anon", "customer"] as const) {
    it(`${actor} sees published projects and their children only`, async () => {
      const who = actor === "anon" ? ({ role: "anon" } as const) : ({ role: "authenticated", userId: customer } as const);
      await as(db, who, async () => {
        expect((await db.query("select slug from public.projects")).rows).toEqual([{ slug: "live-one" }]);
        expect((await db.query<{ project_id: string }>("select project_id from public.project_configurations")).rows).toEqual([{ project_id: publishedId }]);
        expect((await db.query<{ project_id: string }>("select project_id from public.project_media")).rows).toEqual([{ project_id: publishedId }]);
        expect((await db.query<{ name: string }>("select name from storage.objects")).rows).toEqual([{ name: `${publishedId}/a.webp` }]);
      });
    });
  }

  it("developers see drafts", async () => {
    await as(db, { role: "authenticated", userId: dev }, async () => {
      expect((await db.query("select slug from public.projects order by slug")).rows).toEqual([
        { slug: "live-one" },
        { slug: "secret-draft" },
      ]);
    });
  });
});

describe("project management permissions", () => {
  it("customers and anon cannot create, edit or upload", async () => {
    await as(db, { role: "authenticated", userId: customer }, async () => {
      expect(await sqlState(db.query("insert into public.projects (slug, name) values ('x', 'X')"))).toBe("42501");
      const res = await db.query("update public.projects set name = 'Hacked' where id = $1", [publishedId]);
      expect(res.affectedRows).toBe(0);
      expect(await sqlState(db.query("delete from public.projects where id = $1", [publishedId]))).toBe("42501");
      expect(await sqlState(db.query("insert into storage.objects (bucket_id, name) values ('project-images', 'x/evil.png')"))).toBe("42501");
      const del = await db.query("delete from storage.objects");
      expect(del.affectedRows).toBe(0);
    });
    await as(db, { role: "anon" }, async () => {
      expect(await sqlState(db.query("insert into public.projects (slug, name) values ('y', 'Y')"))).toBe("42501");
      expect(await sqlState(db.query("insert into storage.objects (bucket_id, name) values ('project-images', 'y.png')"))).toBe("42501");
    });
  });

  it("even developers cannot hard-delete projects (archive instead)", async () => {
    await as(db, { role: "authenticated", userId: dev }, async () => {
      expect(await sqlState(db.query("delete from public.projects where id = $1", [draftId]))).toBe("42501");
    });
  });

  it("derives server-side fields and locks the slug after publication", async () => {
    await as(db, { role: "authenticated", userId: dev }, async () => {
      const { rows } = await db.query<{ version: number; published_at: string | null; created_by: string }>(
        "update public.projects set version = 999, published_at = null, created_by = gen_random_uuid() where id = $1 returning version, published_at, created_by",
        [publishedId],
      );
      expect(rows[0].version).toBe(2);
      expect(rows[0].published_at).not.toBeNull();
      expect(rows[0].created_by).toBe(dev);
      expect(await sqlState(db.query("update public.projects set slug = 'renamed' where id = $1", [publishedId]))).toBe("RE422");
      // Draft slugs can still change.
      await db.query("update public.projects set slug = 'secret-draft-2' where id = $1", [draftId]);
    });
  });

  it("refuses to publish without an overview and locality", async () => {
    await as(db, { role: "authenticated", userId: dev }, async () => {
      const { rows } = await db.query<{ id: string }>("insert into public.projects (slug, name) values ('empty', 'Empty') returning id");
      expect(await sqlState(db.query("update public.projects set publication_status = 'published' where id = $1", [rows[0].id]))).toBe("RE422");
    });
  });

  it("archiving clears featured and visit intake", async () => {
    await as(db, { role: "authenticated", userId: dev }, async () => {
      const { rows } = await db.query<{ archived_at: string | null; accepting_visits: boolean; is_featured: boolean }>(
        "update public.projects set publication_status = 'archived', is_featured = true where id = $1 returning archived_at, accepting_visits, is_featured",
        [draftId],
      );
      expect(rows[0]).toMatchObject({ accepting_visits: false, is_featured: false });
      expect(rows[0].archived_at).not.toBeNull();
    });
  });

  it("rejects media rows that break type, size or path rules", async () => {
    await as(db, { role: "authenticated", userId: dev }, async () => {
      const insert = (kind: string, bucket: string, path: string, mime: string, size: number) =>
        sqlState(db.query(
          "insert into public.project_media (project_id, kind, bucket, path, mime_type, size_bytes) values ($1, $2, $3, $4, $5, $6)",
          [publishedId, kind, bucket, path, mime, size],
        ));
      expect(await insert("gallery", "project-images", `${publishedId}/x.svg`, "image/svg+xml", 10)).toBe("23514");
      expect(await insert("gallery", "project-images", `${publishedId}/big.png`, "image/png", 20_000_000)).toBe("23514");
      expect(await insert("brochure", "project-images", `${publishedId}/b.pdf`, "application/pdf", 10)).toBe("23514");
      expect(await insert("gallery", "project-images", `other-project/x.png`, "image/png", 10)).toBe("23514");
    });
  });
});
