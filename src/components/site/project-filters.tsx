import Link from "next/link";
import { Button } from "@/components/ui/button";
import { hasActiveFilters, type ProjectFilters as Filters } from "@/lib/projects/filters";
import { CONSTRUCTION_STATUS_LABELS, type ConstructionStatus } from "@/lib/projects/types";

/**
 * Plain GET form: filters live in the URL (shareable, back-button friendly)
 * and work without JavaScript.
 */
export function ProjectFilters({
  filters,
  options,
}: {
  filters: Filters;
  options: { locations: string[]; bedrooms: number[]; statuses: ConstructionStatus[] };
}) {
  return (
    <form method="get" action="/projects" role="search" aria-label="Filter projects" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <div>
          <label htmlFor="f-location" className="mb-1.5 block text-sm font-medium">Location</label>
          <select id="f-location" name="location" className="field" defaultValue={filters.location ?? ""}>
            <option value="">All locations</option>
            {options.locations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-bedrooms" className="mb-1.5 block text-sm font-medium">Bedrooms</label>
          <select id="f-bedrooms" name="bedrooms" className="field" defaultValue={filters.bedrooms?.toString() ?? ""}>
            <option value="">Any</option>
            {options.bedrooms.map((b) => (
              <option key={b} value={b}>{b} bedroom</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-status" className="mb-1.5 block text-sm font-medium">Construction status</label>
          <select id="f-status" name="status" className="field" defaultValue={filters.status ?? ""}>
            <option value="">Any status</option>
            {options.statuses.map((s) => (
              <option key={s} value={s}>{CONSTRUCTION_STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          <Button type="submit" className="flex-1 lg:flex-none">Apply filters</Button>
          {hasActiveFilters(filters) && (
            <Link href="/projects" className="inline-flex min-h-11 items-center px-3 text-brand underline underline-offset-4">
              Clear
            </Link>
          )}
        </div>
      </div>
    </form>
  );
}
