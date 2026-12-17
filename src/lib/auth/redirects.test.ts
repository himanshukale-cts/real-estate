import { describe, expect, it } from "vitest";
import { isAllowedForRole, landingPath, loginUrl, safeNextPath } from "./redirects";

const site = "https://homes.example.com";

describe("safeNextPath", () => {
  it.each([
    ["/projects/lakeview/visit", "/projects/lakeview/visit"],
    ["/account/visits?tab=past#top", "/account/visits?tab=past#top"],
    ["https://homes.example.com/dashboard", "/dashboard"],
  ])("accepts same-origin %s", (input, expected) => {
    expect(safeNextPath(input, site)).toBe(expected);
  });

  it.each([
    "https://evil.example.net/phish",
    "//evil.example.net",
    "/\\evil.example.net",
    "\\\\evil.example.net",
    "javascript:alert(1)",
    "data:text/html,hi",
    "https://homes.example.com.evil.net/",
    "http://homes.example.com/dashboard", // different scheme = different origin
    "/ok\nSet-Cookie: x",
    "",
    "   ",
    `/${"a".repeat(600)}`,
  ])("rejects %j", (input) => {
    expect(safeNextPath(input, site)).toBeNull();
  });

  it("rejects non-string values", () => {
    expect(safeNextPath(undefined, site)).toBeNull();
    expect(safeNextPath(["/dashboard"], site)).toBeNull();
    expect(safeNextPath(42, site)).toBeNull();
  });
});

describe("role-based landing", () => {
  it("keeps the booking flow for customers", () => {
    expect(landingPath("customer", "/projects/lakeview/visit", site)).toBe("/projects/lakeview/visit");
  });

  it("never sends customers into the dashboard, whatever `next` says", () => {
    expect(landingPath("customer", "/dashboard/visits", site)).toBe("/account/visits");
    expect(isAllowedForRole("/dashboardx", "developer_admin")).toBe(false);
  });

  it("sends developers to the dashboard, ignoring customer destinations", () => {
    expect(landingPath("developer_admin", "/projects/lakeview/visit", site)).toBe("/dashboard");
    expect(landingPath("developer_admin", "/dashboard/visits?status=requested", site)).toBe("/dashboard/visits?status=requested");
  });

  it("falls back to the role home for unsafe input", () => {
    expect(landingPath("customer", "https://evil.example.net", site)).toBe("/account/visits");
    expect(landingPath("developer_admin", "//evil", site)).toBe("/dashboard");
  });

  it("builds encoded login URLs", () => {
    expect(loginUrl("/projects/a/visit")).toBe("/login?next=%2Fprojects%2Fa%2Fvisit");
    expect(loginUrl("/dashboard", "developer")).toBe("/developer/login?next=%2Fdashboard");
  });
});
