import Link from "next/link";
import { PublicationBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Field, Fieldset } from "@/components/ui/field";
import { PlaceholderImage } from "@/components/ui/placeholder-image";
import { PrototypeForm } from "@/components/ui/prototype-form";
import {
  CONSTRUCTION_STATUSES,
  CONSTRUCTION_STATUS_LABELS,
  type Amenity,
  type Project,
  type ProjectConfiguration,
} from "@/lib/projects/types";

const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif";

/**
 * Project create/edit form. Phase 3 wires this to Server Actions that check
 * the developer role, validate input, upload via signed URLs and send the
 * row `version` so concurrent edits from two tabs are detected.
 */
export function ProjectEditor({
  project,
  amenities,
  activeVisitCount = 0,
}: {
  project: Project | null;
  amenities: Amenity[];
  activeVisitCount?: number;
}) {
  const isNew = project === null;
  const status = project?.publicationStatus ?? "draft";
  const slugLocked = Boolean(project?.publishedAt);
  const configs: (ProjectConfiguration | null)[] = [...(project?.configurations ?? []), null];

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_20rem]">
      <PrototypeForm ariaLabel={isNew ? "Create project" : `Edit ${project.name}`} className="space-y-6" notice="Prototype only — changes were not saved.">
        {project && <input type="hidden" name="expectedVersion" value={project.updatedAt} />}

        <Fieldset legend="Basics">
          <Field label="Project name" htmlFor="pe-name">
            <input id="pe-name" name="name" className="field" defaultValue={project?.name} required maxLength={120} />
          </Field>
          <Field
            label="Web address (slug)"
            htmlFor="pe-slug"
            hint={slugLocked ? "Locked after first publication so existing links keep working." : "Lowercase letters, numbers and hyphens."}
          >
            <input
              id="pe-slug"
              name="slug"
              className="field"
              defaultValue={project?.slug}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              readOnly={slugLocked}
              aria-describedby="pe-slug-hint"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Locality" htmlFor="pe-locality">
              <input id="pe-locality" name="locality" className="field" defaultValue={project?.locality} required maxLength={80} />
            </Field>
            <Field label="City" htmlFor="pe-city">
              <input id="pe-city" name="city" className="field" defaultValue={project?.city} required maxLength={80} />
            </Field>
          </div>
          <Field label="Overview" htmlFor="pe-overview">
            <textarea id="pe-overview" name="overview" rows={6} className="field" defaultValue={project?.overview} required maxLength={5000} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Construction status" htmlFor="pe-construction" hint="Independent of whether the project is published.">
              <select id="pe-construction" name="constructionStatus" className="field" defaultValue={project?.constructionStatus ?? "upcoming"} aria-describedby="pe-construction-hint">
                {CONSTRUCTION_STATUSES.map((s) => (
                  <option key={s} value={s}>{CONSTRUCTION_STATUS_LABELS[s]}</option>
                ))}
              </select>
            </Field>
            <Field label="Registration number" htmlFor="pe-reg" optional hint="If required in your jurisdiction.">
              <input id="pe-reg" name="registrationNumber" className="field" defaultValue={project?.registrationNumber ?? ""} maxLength={60} aria-describedby="pe-reg-hint" />
            </Field>
          </div>
        </Fieldset>

        <Fieldset legend="Configurations" description="One row per unit type. Leave the last row empty if not needed.">
          <div className="space-y-3">
            {configs.map((c, i) => (
              <div key={c?.id ?? "new"} className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-[1fr_6rem_7rem_7rem]">
                <Field label="Label" htmlFor={`pe-c${i}-label`}>
                  <input id={`pe-c${i}-label`} name={`configs.${i}.label`} className="field" defaultValue={c?.label} placeholder="e.g. 2 bedroom" maxLength={40} />
                </Field>
                <Field label="Bedrooms" htmlFor={`pe-c${i}-beds`}>
                  <input id={`pe-c${i}-beds`} name={`configs.${i}.bedrooms`} type="number" min={0} max={10} className="field" defaultValue={c?.bedrooms} />
                </Field>
                <Field label="Min area" htmlFor={`pe-c${i}-min`}>
                  <input id={`pe-c${i}-min`} name={`configs.${i}.areaMin`} type="number" min={0} className="field" defaultValue={c?.areaMin ?? ""} />
                </Field>
                <Field label="Max area" htmlFor={`pe-c${i}-max`}>
                  <input id={`pe-c${i}-max`} name={`configs.${i}.areaMax`} type="number" min={0} className="field" defaultValue={c?.areaMax ?? ""} />
                </Field>
              </div>
            ))}
          </div>
          <p className="text-sm text-ink-muted">Areas in sq ft. Prices show as “On request” until pricing display is decided.</p>
        </Fieldset>

        <Fieldset legend="Amenities">
          <div className="grid gap-2 sm:grid-cols-2">
            {amenities.map((a) => (
              <label key={a.id} className="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3">
                <input type="checkbox" name="amenities" value={a.id} defaultChecked={project?.amenityIds.includes(a.id)} className="size-4 accent-brand" />
                {a.name}
              </label>
            ))}
          </div>
        </Fieldset>

        <Fieldset legend="Media" description="Images: JPEG, PNG, WebP or AVIF up to 10 MB. Brochure: PDF up to 25 MB. Files stay private until the project is published.">
          <Field label="Cover image" htmlFor="pe-cover">
            <input id="pe-cover" name="cover" type="file" accept={IMAGE_TYPES} className="field" />
          </Field>
          <Field label="Cover image description (alt text)" htmlFor="pe-cover-alt" hint="Describe the image for people using screen readers.">
            <input id="pe-cover-alt" name="coverAlt" className="field" defaultValue={project?.cover?.altText} maxLength={200} aria-describedby="pe-cover-alt-hint" />
          </Field>

          <div>
            <p className="mb-2 text-sm font-medium">Gallery</p>
            {project && project.gallery.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {project.gallery.map((m, i) => (
                  <li key={m.id} className="rounded-lg border border-line p-2">
                    <PlaceholderImage label={m.altText} caption={m.caption} />
                    <Field label={`Image ${i + 1} alt text`} htmlFor={`pe-g-${m.id}`} className="mt-2">
                      <input id={`pe-g-${m.id}`} name={`gallery.${m.id}.alt`} className="field" defaultValue={m.altText} maxLength={200} />
                    </Field>
                    <label className="mt-2 flex items-center gap-2 text-sm text-danger">
                      <input type="checkbox" name="removeMedia" value={m.id} className="size-4" /> Remove this image
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">No gallery images yet.</p>
            )}
            <Field label="Add gallery images" htmlFor="pe-gallery" className="mt-3">
              <input id="pe-gallery" name="gallery" type="file" accept={IMAGE_TYPES} multiple className="field" />
            </Field>
          </div>

          <Field
            label="Brochure (PDF)"
            htmlFor="pe-brochure"
            hint={project?.brochure ? `Current: ${project.brochure.fileName}. Uploading replaces it.` : "No brochure uploaded."}
          >
            <input id="pe-brochure" name="brochure" type="file" accept="application/pdf" className="field" aria-describedby="pe-brochure-hint" />
          </Field>
        </Fieldset>

        <Fieldset legend="Visibility">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="isFeatured" defaultChecked={project?.isFeatured} className="mt-1 size-4 accent-brand" />
            <span>
              <span className="font-medium">Feature on the home page</span>
              <span className="block text-sm text-ink-muted">Only shown while the project is published.</span>
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="acceptingVisits" defaultChecked={project?.acceptingVisits} className="mt-1 size-4 accent-brand" />
            <span>
              <span className="font-medium">Accept site visit requests</span>
              <span className="block text-sm text-ink-muted">Turning this off stops new requests; existing visits continue.</span>
            </span>
          </label>
        </Fieldset>

        <div className="flex flex-wrap gap-3">
          <Button type="submit">{isNew ? "Create draft" : "Save changes"}</Button>
          <Link href="/dashboard/projects" className="inline-flex min-h-11 items-center px-3 text-brand underline underline-offset-4">Cancel</Link>
        </div>
      </PrototypeForm>

      {!isNew && (
        <aside aria-labelledby="pub-heading" className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 id="pub-heading" className="font-semibold">Publication</h2>
            <p className="mt-2 flex items-center gap-2 text-sm">Current status: <PublicationBadge status={status} /></p>
            <Link href={`/dashboard/projects/${project.id}/preview`} className="mt-3 inline-block text-brand underline underline-offset-4">
              Preview as visitors see it
            </Link>
            <div className="mt-4 space-y-3">
              {status !== "published" && status !== "archived" && (
                <PrototypeForm ariaLabel="Publish project" notice="Prototype only — not published. Live: the project, its media and filters update on the public site.">
                  <Button type="submit" className="w-full">Publish</Button>
                </PrototypeForm>
              )}
              {status === "published" && (
                <PrototypeForm ariaLabel="Unpublish project" notice="Prototype only — not unpublished.">
                  {activeVisitCount > 0 && (
                    <p className="mb-2 rounded-lg bg-warning-soft px-3 py-2 text-sm">
                      {activeVisitCount} active visit {activeVisitCount === 1 ? "request continues" : "requests continue"} after unpublishing.
                    </p>
                  )}
                  <Button type="submit" variant="secondary" className="w-full">Unpublish</Button>
                </PrototypeForm>
              )}
              {status !== "archived" ? (
                <PrototypeForm ariaLabel="Archive project" notice="Prototype only — not archived.">
                  <p className="mb-2 text-sm text-ink-muted">Archiving hides the project everywhere but keeps its visit history.</p>
                  <Button type="submit" variant="danger" className="w-full">Archive</Button>
                </PrototypeForm>
              ) : (
                <p className="text-sm text-ink-muted">Archived projects keep their visit history. Restore to draft to edit and republish.</p>
              )}
            </div>
          </section>
        </aside>
      )}
    </div>
  );
}
