import { CONSTRUCTION_STATUSES, type ConstructionStatus, type Project } from "./types";

export type ProjectFilters = {
  location: string | null;
  bedrooms: number | null;
  status: ConstructionStatus | null;
};

type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Parses untrusted query params. Unknown or malformed values are ignored, never echoed. */
export function parseProjectFilters(params: RawSearchParams): ProjectFilters {
  const location = first(params.location)?.trim().slice(0, 80) || null;

  const bedroomsRaw = first(params.bedrooms);
  const bedroomsNum = bedroomsRaw && /^\d{1,2}$/.test(bedroomsRaw) ? Number(bedroomsRaw) : null;
  const bedrooms = bedroomsNum && bedroomsNum > 0 ? bedroomsNum : null;

  const statusRaw = first(params.status);
  const status = CONSTRUCTION_STATUSES.includes(statusRaw as ConstructionStatus)
    ? (statusRaw as ConstructionStatus)
    : null;

  return { location, bedrooms, status };
}

export function applyProjectFilters(projects: Project[], filters: ProjectFilters): Project[] {
  return projects.filter(
    (p) =>
      (!filters.location || p.locality === filters.location) &&
      (!filters.bedrooms || p.configurations.some((c) => c.bedrooms === filters.bedrooms)) &&
      (!filters.status || p.constructionStatus === filters.status),
  );
}

/** Filter options are derived from the given (published) projects only. */
export function projectFilterOptions(projects: Project[]) {
  const locations = [...new Set(projects.map((p) => p.locality))].sort();
  const bedrooms = [...new Set(projects.flatMap((p) => p.configurations.map((c) => c.bedrooms)))].sort(
    (a, b) => a - b,
  );
  const statuses = CONSTRUCTION_STATUSES.filter((s) =>
    projects.some((p) => p.constructionStatus === s),
  );
  return { locations, bedrooms, statuses };
}

export function hasActiveFilters(filters: ProjectFilters) {
  return Boolean(filters.location || filters.bedrooms || filters.status);
}
