/**
 * Project domain types. These mirror the planned Postgres schema
 * (projects, project_configurations, amenities, project_media) so that
 * Phase 3 can swap the demo source for Supabase without changing the UI.
 */

export const CONSTRUCTION_STATUSES = [
  "upcoming",
  "under_construction",
  "ready_to_move",
  "completed",
] as const;
export type ConstructionStatus = (typeof CONSTRUCTION_STATUSES)[number];

export const CONSTRUCTION_STATUS_LABELS: Record<ConstructionStatus, string> = {
  upcoming: "Upcoming",
  under_construction: "Under construction",
  ready_to_move: "Ready to move in",
  completed: "Completed",
};

/** Publication is deliberately separate from construction status. */
export const PUBLICATION_STATUSES = ["draft", "published", "unpublished", "archived"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const PUBLICATION_STATUS_LABELS: Record<PublicationStatus, string> = {
  draft: "Draft",
  published: "Published",
  unpublished: "Unpublished",
  archived: "Archived",
};

export type ProjectConfiguration = {
  id: string;
  label: string;
  bedrooms: number;
  areaMin: number | null;
  areaMax: number | null;
  areaUnit: "sq ft" | "sq m";
  priceOnRequest: boolean;
};

export type ProjectMedia = {
  id: string;
  kind: "cover" | "gallery" | "brochure";
  altText: string;
  caption?: string;
  /** Phase 1: always null — real files arrive with Supabase Storage in Phase 3. */
  url: string | null;
  fileName?: string;
  sizeBytes?: number;
};

export type Amenity = { id: string; name: string };

export type Project = {
  id: string;
  slug: string;
  name: string;
  city: string;
  locality: string;
  overview: string;
  constructionStatus: ConstructionStatus;
  publicationStatus: PublicationStatus;
  isFeatured: boolean;
  acceptingVisits: boolean;
  registrationNumber: string | null;
  configurations: ProjectConfiguration[];
  amenityIds: string[];
  cover: ProjectMedia | null;
  gallery: ProjectMedia[];
  brochure: ProjectMedia | null;
  updatedAt: string;
  publishedAt: string | null;
};

export function bedroomSummary(project: Pick<Project, "configurations">): string {
  const beds = [...new Set(project.configurations.map((c) => c.bedrooms))].sort((a, b) => a - b);
  if (beds.length === 0) return "Configurations to be announced";
  if (beds.length === 1) return `${beds[0]} bedroom`;
  return `${beds.slice(0, -1).join(", ")} & ${beds.at(-1)} bedroom`;
}

export function areaSummary(config: ProjectConfiguration): string {
  const { areaMin, areaMax, areaUnit } = config;
  if (areaMin == null && areaMax == null) return "Area to be confirmed";
  if (areaMin != null && areaMax != null && areaMin !== areaMax) {
    return `${areaMin.toLocaleString("en")}–${areaMax.toLocaleString("en")} ${areaUnit}`;
  }
  return `${(areaMin ?? areaMax)!.toLocaleString("en")} ${areaUnit}`;
}
