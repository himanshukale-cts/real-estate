import { describe, expect, it } from "vitest";
import { describeDbError, GENERIC_ERROR } from "./db-errors";

describe("describeDbError", () => {
  it("passes through our user-facing RPC messages", () => {
    expect(describeDbError({ code: "RE409", message: "This visit was updated elsewhere." })).toEqual({
      kind: "conflict",
      message: "This visit was updated elsewhere.",
    });
    expect(describeDbError({ code: "RE424", message: "Duplicate" }).kind).toBe("duplicate");
  });

  it("hides internal database errors", () => {
    expect(describeDbError({ code: "42501", message: 'permission denied for table "visit_requests"' })).toEqual({
      kind: "unknown",
      message: GENERIC_ERROR,
    });
    expect(describeDbError({ code: "23505", message: "duplicate key value violates unique constraint" }).message).toBe(GENERIC_ERROR);
    expect(describeDbError(null).message).toBe(GENERIC_ERROR);
  });
});
