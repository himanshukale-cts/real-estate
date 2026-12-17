import "./guard";
import type { Amenity, Project, ProjectConfiguration, ProjectMedia } from "@/lib/projects/types";

/*
 * SAMPLE DATA — Phase 1 prototype only.
 * Project names, localities and text are placeholders for layout review and
 * are not real projects. No prices are shown because pricing display is an
 * open decision; images and brochures are deliberately absent.
 */

export const DEMO_AMENITIES: Amenity[] = [
  { id: "clubhouse", name: "Clubhouse" },
  { id: "pool", name: "Swimming pool" },
  { id: "gym", name: "Fitness centre" },
  { id: "play", name: "Children's play area" },
  { id: "garden", name: "Landscaped garden" },
  { id: "parking", name: "Covered parking" },
  { id: "power", name: "Power backup" },
  { id: "security", name: "24/7 security" },
  { id: "track", name: "Jogging track" },
  { id: "lifts", name: "Lifts" },
];

const SAMPLE_OVERVIEW =
  "[Sample text] This placeholder description shows how a project overview will appear. " +
  "The developer will replace it with the approved description: location, specifications, " +
  "approvals and possession timeline.";

function config(id: string, bedrooms: number, areaMin: number, areaMax: number): ProjectConfiguration {
  return { id, label: `${bedrooms} bedroom`, bedrooms, areaMin, areaMax, areaUnit: "sq ft", priceOnRequest: true };
}

function gallery(projectId: string, name: string, count = 4): ProjectMedia[] {
  const subjects = ["Exterior view", "Entrance lobby", "Sample living room", "Amenity deck", "Site plan"];
  return Array.from({ length: count }, (_, i) => ({
    id: `${projectId}-g${i + 1}`,
    kind: "gallery" as const,
    altText: `${name} — ${subjects[i % subjects.length]} (image to be supplied)`,
    caption: subjects[i % subjects.length],
    url: null,
  }));
}

function cover(projectId: string, name: string): ProjectMedia {
  return { id: `${projectId}-cover`, kind: "cover", altText: `${name} — cover image to be supplied`, url: null };
}

export const DEMO_PROJECTS: Project[] = [
  {
    id: "prj-lakeview",
    slug: "lakeview-heights",
    name: "Lakeview Heights",
    city: "Sample City",
    locality: "Lakeside",
    overview: SAMPLE_OVERVIEW,
    constructionStatus: "under_construction",
    publicationStatus: "published",
    isFeatured: true,
    acceptingVisits: true,
    registrationNumber: null,
    configurations: [config("lv-2", 2, 980, 1120), config("lv-3", 3, 1340, 1510)],
    amenityIds: ["clubhouse", "pool", "gym", "play", "parking", "security", "lifts"],
    cover: cover("prj-lakeview", "Lakeview Heights"),
    gallery: gallery("prj-lakeview", "Lakeview Heights", 5),
    brochure: {
      id: "prj-lakeview-brochure",
      kind: "brochure",
      altText: "Lakeview Heights brochure",
      url: null,
      fileName: "lakeview-heights-brochure.pdf",
      sizeBytes: 4_400_000,
    },
    updatedAt: "2026-12-10T09:15:00Z",
    publishedAt: "2026-11-02T05:00:00Z",
  },
  {
    id: "prj-orchard",
    slug: "orchard-park",
    name: "Orchard Park",
    city: "Sample City",
    locality: "North District",
    overview: SAMPLE_OVERVIEW,
    constructionStatus: "ready_to_move",
    publicationStatus: "published",
    isFeatured: true,
    acceptingVisits: true,
    registrationNumber: null,
    configurations: [config("op-1", 1, 610, 680), config("op-2", 2, 890, 1010), config("op-3", 3, 1250, 1300)],
    amenityIds: ["clubhouse", "gym", "garden", "parking", "power", "security", "track", "lifts"],
    cover: cover("prj-orchard", "Orchard Park"),
    gallery: gallery("prj-orchard", "Orchard Park"),
    brochure: null,
    updatedAt: "2026-12-03T11:40:00Z",
    publishedAt: "2026-06-14T05:00:00Z",
  },
  {
    id: "prj-riverside",
    slug: "riverside-court",
    name: "Riverside Court",
    city: "Sample City",
    locality: "Riverside",
    overview: SAMPLE_OVERVIEW,
    constructionStatus: "upcoming",
    publicationStatus: "published",
    isFeatured: false,
    acceptingVisits: false,
    registrationNumber: null,
    configurations: [config("rc-3", 3, 1420, 1580), config("rc-4", 4, 1890, 2100)],
    amenityIds: ["clubhouse", "pool", "garden", "parking", "security"],
    cover: cover("prj-riverside", "Riverside Court"),
    gallery: gallery("prj-riverside", "Riverside Court", 3),
    brochure: null,
    updatedAt: "2026-12-12T07:05:00Z",
    publishedAt: "2026-12-01T05:00:00Z",
  },
  {
    id: "prj-hillcrest",
    slug: "hillcrest-towers",
    name: "Hillcrest Towers",
    city: "Sample City",
    locality: "Hill Road",
    overview: SAMPLE_OVERVIEW,
    constructionStatus: "completed",
    publicationStatus: "published",
    isFeatured: true,
    acceptingVisits: true,
    registrationNumber: null,
    configurations: [config("ht-2", 2, 1010, 1080), config("ht-3", 3, 1390, 1450)],
    amenityIds: ["gym", "play", "garden", "parking", "power", "security", "lifts"],
    cover: cover("prj-hillcrest", "Hillcrest Towers"),
    gallery: gallery("prj-hillcrest", "Hillcrest Towers"),
    brochure: null,
    updatedAt: "2026-10-21T10:00:00Z",
    publishedAt: "2025-09-30T05:00:00Z",
  },
  {
    id: "prj-meadow",
    slug: "meadow-gardens",
    name: "Meadow Gardens",
    city: "Sample City",
    locality: "East End",
    overview: SAMPLE_OVERVIEW,
    constructionStatus: "upcoming",
    publicationStatus: "draft",
    isFeatured: false,
    acceptingVisits: false,
    registrationNumber: null,
    configurations: [config("mg-2", 2, 940, 990)],
    amenityIds: ["garden", "parking"],
    cover: null,
    gallery: [],
    brochure: null,
    updatedAt: "2026-12-15T12:30:00Z",
    publishedAt: null,
  },
  {
    id: "prj-station",
    slug: "station-view",
    name: "Station View",
    city: "Sample City",
    locality: "Central",
    overview: SAMPLE_OVERVIEW,
    constructionStatus: "completed",
    publicationStatus: "archived",
    isFeatured: false,
    acceptingVisits: false,
    registrationNumber: null,
    configurations: [config("sv-2", 2, 900, 950)],
    amenityIds: ["parking", "security"],
    cover: cover("prj-station", "Station View"),
    gallery: [],
    brochure: null,
    updatedAt: "2026-11-25T08:00:00Z",
    publishedAt: "2024-03-01T05:00:00Z",
  },
];
