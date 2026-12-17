import { describe, expect, it } from "vitest";
import { applyProjectFilters, parseProjectFilters, projectFilterOptions } from "./filters";
import type { Project } from "./types";

function project(partial: Partial<Project>): Project {
  return {
    id: "p",
    slug: "p",
    name: "P",
    city: "City",
    locality: "North",
    overview: "",
    constructionStatus: "upcoming",
    publicationStatus: "published",
    isFeatured: false,
    acceptingVisits: true,
    registrationNumber: null,
    configurations: [],
    amenityIds: [],
    cover: null,
    gallery: [],
    brochure: null,
    updatedAt: "2026-01-01T00:00:00Z",
    publishedAt: "2026-01-01T00:00:00Z",
    ...partial,
  };
}

const cfg = (bedrooms: number) => ({
  id: `c${bedrooms}`,
  label: `${bedrooms} bed`,
  bedrooms,
  areaMin: null,
  areaMax: null,
  areaUnit: "sq ft" as const,
  priceOnRequest: true,
});

describe("parseProjectFilters", () => {
  it("accepts valid values", () => {
    expect(parseProjectFilters({ location: "North", bedrooms: "3", status: "ready_to_move" })).toEqual({
      location: "North",
      bedrooms: 3,
      status: "ready_to_move",
    });
  });

  it("ignores malformed or unknown values", () => {
    expect(parseProjectFilters({ bedrooms: "3; drop", status: "<script>", location: "  " })).toEqual({
      location: null,
      bedrooms: null,
      status: null,
    });
    expect(parseProjectFilters({ bedrooms: "0" }).bedrooms).toBeNull();
  });

  it("uses the first value when a param is repeated", () => {
    expect(parseProjectFilters({ bedrooms: ["2", "4"] }).bedrooms).toBe(2);
  });
});

describe("applyProjectFilters", () => {
  const a = project({ id: "a", locality: "North", configurations: [cfg(2), cfg(3)] });
  const b = project({ id: "b", locality: "South", constructionStatus: "completed", configurations: [cfg(4)] });

  it("combines filters with AND", () => {
    expect(applyProjectFilters([a, b], { location: "North", bedrooms: 3, status: null })).toEqual([a]);
    expect(applyProjectFilters([a, b], { location: "North", bedrooms: 4, status: null })).toEqual([]);
    expect(applyProjectFilters([a, b], { location: null, bedrooms: null, status: "completed" })).toEqual([b]);
  });

  it("derives options only from the given projects", () => {
    expect(projectFilterOptions([a, b])).toEqual({
      locations: ["North", "South"],
      bedrooms: [2, 3, 4],
      statuses: ["upcoming", "completed"],
    });
  });
});
