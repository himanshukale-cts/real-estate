import "server-only";
/**
 * Public read model: only published projects ever leave this module.
 *
 * PHASE 1 SOURCE: sample data (src/demo). Phase 3 replaces the bodies with
 * Supabase queries using the publishable key and RLS (`publication_status =
 * 'published'`), cached with `use cache` + cacheTag("projects").
 */
import { DEMO_AMENITIES, DEMO_PROJECTS } from "@/demo/projects";
import type { Amenity, Project } from "@/lib/projects/types";

export async function getPublishedProjects(): Promise<Project[]> {
  return DEMO_PROJECTS.filter((p) => p.publicationStatus === "published");
}

export async function getFeaturedProjects(): Promise<Project[]> {
  return (await getPublishedProjects()).filter((p) => p.isFeatured);
}

export async function getPublishedProjectBySlug(slug: string): Promise<Project | null> {
  return (await getPublishedProjects()).find((p) => p.slug === slug) ?? null;
}

export async function getAmenities(): Promise<Amenity[]> {
  return DEMO_AMENITIES;
}
