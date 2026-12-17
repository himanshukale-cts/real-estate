import "server-only";
/**
 * Developer dashboard read model.
 *
 * Every function starts with `await requireDeveloperAdmin()` (Phase 2).
 * SOURCE: still sample data — Phase 3 (projects) and Phase 4 (visits,
 * enquiries) switch these to Supabase queries under RLS; staff notes then
 * come from a table customers cannot read.
 */
import { DEMO_NOW } from "@/demo/guard";
import { DEMO_ENQUIRIES, type Enquiry, type EnquiryStatus } from "@/demo/enquiries";
import { DEMO_AMENITIES, DEMO_PROJECTS } from "@/demo/projects";
import { DEMO_STAFF_NOTES, DEMO_VISITS } from "@/demo/visits";
import { requireDeveloperAdmin } from "@/lib/auth/session";
import { businessDay } from "@/lib/format";
import type { Project } from "@/lib/projects/types";
import { ACTIVE_VISIT_STATUSES, VISIT_STATUSES, type VisitRequest, type VisitStatus } from "@/lib/visits/types";

export { ENQUIRY_STATUSES } from "@/demo/enquiries";
export type { Enquiry, EnquiryStatus };

/** Reference "now" for sample data. Live features use the real clock. */
export function dashboardNow() {
  return DEMO_NOW;
}

export async function getAllProjects(): Promise<Project[]> {
  await requireDeveloperAdmin();
  return [...DEMO_PROJECTS].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getProjectById(id: string) {
  await requireDeveloperAdmin();
  return DEMO_PROJECTS.find((p) => p.id === id) ?? null;
}

export async function getAmenityOptions() {
  await requireDeveloperAdmin();
  return DEMO_AMENITIES;
}

export type VisitQuery = {
  q: string | null;
  projectId: string | null;
  status: VisitStatus | null;
  from: string | null; // yyyy-mm-dd
  to: string | null;
  page: number;
};

export const VISITS_PAGE_SIZE = 10;

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null;
const isDate = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export function parseVisitQuery(raw: Raw): VisitQuery {
  const status = one(raw.status);
  const page = Number(one(raw.page) ?? "1");
  return {
    q: one(raw.q)?.slice(0, 100) ?? null,
    projectId: one(raw.project),
    status: VISIT_STATUSES.includes(status as VisitStatus) ? (status as VisitStatus) : null,
    from: isDate(one(raw.from)),
    to: isDate(one(raw.to)),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Effective date used for date filtering: appointment if one exists, else preferred. */
function visitDate(v: VisitRequest) {
  return (v.appointment ?? v.preferred).start;
}

export async function searchVisits(query: VisitQuery) {
  await requireDeveloperAdmin();
  const q = query.q?.toLowerCase();
  const matches = DEMO_VISITS.filter((v) => {
    if (query.projectId && v.projectId !== query.projectId) return false;
    if (query.status && v.status !== query.status) return false;
    const day = businessDay(visitDate(v));
    if (query.from && day < query.from) return false;
    if (query.to && day > query.to) return false;
    if (q) {
      const hay = `${v.reference} ${v.contactName} ${v.contactEmail} ${v.contactPhone}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = matches.length;
  const pageCount = Math.max(1, Math.ceil(total / VISITS_PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  const rows = matches.slice((page - 1) * VISITS_PAGE_SIZE, page * VISITS_PAGE_SIZE);
  return { rows, total, page, pageCount };
}

export async function countActiveVisitsForProject(projectId: string) {
  await requireDeveloperAdmin();
  return DEMO_VISITS.filter((v) => v.projectId === projectId && ACTIVE_VISIT_STATUSES.includes(v.status)).length;
}

export async function getVisitById(id: string) {
  await requireDeveloperAdmin();
  return DEMO_VISITS.find((v) => v.id === id) ?? null;
}

export async function getStaffNotes(visitId: string) {
  await requireDeveloperAdmin();
  return DEMO_STAFF_NOTES[visitId] ?? [];
}

export async function getEnquiries(status: EnquiryStatus | null) {
  await requireDeveloperAdmin();
  return DEMO_ENQUIRIES.filter((e) => !status || e.status === status).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

/** Counts are computed from records â€” never hard-coded. */
export async function getOverviewCounts() {
  await requireDeveloperAdmin();
  const now = dashboardNow();
  const pendingRequests = DEMO_VISITS.filter((v) => v.status === "requested").length;
  const awaitingCustomer = DEMO_VISITS.filter((v) => v.status === "reschedule_proposed").length;
  const openChangeRequests = DEMO_VISITS.filter((v) => v.openChangeRequest?.status === "open").length;
  const upcomingConfirmed = DEMO_VISITS.filter(
    (v) =>
      (v.status === "confirmed" || v.status === "reschedule_proposed") &&
      v.appointment &&
      new Date(v.appointment.start) > now,
  ).length;
  const publishedProjects = DEMO_PROJECTS.filter((p) => p.publicationStatus === "published").length;
  const newEnquiries = DEMO_ENQUIRIES.filter((e) => e.status === "new").length;
  return { pendingRequests, awaitingCustomer, openChangeRequests, upcomingConfirmed, publishedProjects, newEnquiries };
}

export async function getUpcomingAppointments(limit = 5) {
  await requireDeveloperAdmin();
  const now = dashboardNow();
  return DEMO_VISITS.filter((v) => v.appointment && new Date(v.appointment.start) > now && v.status !== "cancelled")
    .sort((a, b) => a.appointment!.start.localeCompare(b.appointment!.start))
    .slice(0, limit);
}

export async function getRecentRequests(limit = 5) {
  await requireDeveloperAdmin();
  return DEMO_VISITS.filter((v) => v.status === "requested")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
