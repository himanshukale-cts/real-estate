import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { ConstructionBadge, PublicationBadge } from "@/components/status-badges";
import { ButtonLink } from "@/components/ui/button";
import { getAllProjects } from "@/lib/data/dashboard";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Projects" };

export default async function DashboardProjectsPage() {
  const projects = await getAllProjects();
  return (
    <>
      <PageHeader
        title="Projects"
        description="Publication controls what visitors can see. Construction status is shown to visitors separately."
        actions={<ButtonLink href="/dashboard/projects/new">New project</ButtonLink>}
      />
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <caption className="sr-only">All projects, most recently updated first</caption>
          <thead className="bg-sand">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Project</th>
              <th scope="col" className="px-4 py-3 font-semibold">Publication</th>
              <th scope="col" className="px-4 py-3 font-semibold">Construction</th>
              <th scope="col" className="px-4 py-3 font-semibold">Featured</th>
              <th scope="col" className="px-4 py-3 font-semibold">Site visits</th>
              <th scope="col" className="px-4 py-3 font-semibold">Updated</th>
              <th scope="col" className="px-4 py-3 font-semibold"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <th scope="row" className="px-4 py-3 font-medium">
                  <Link href={`/dashboard/projects/${p.id}`} className="text-brand underline-offset-4 hover:underline">{p.name}</Link>
                  <span className="block font-normal text-ink-muted">{p.locality}</span>
                </th>
                <td className="px-4 py-3"><PublicationBadge status={p.publicationStatus} /></td>
                <td className="px-4 py-3"><ConstructionBadge status={p.constructionStatus} /></td>
                <td className="px-4 py-3">{p.isFeatured ? "Yes" : "No"}</td>
                <td className="px-4 py-3">{p.acceptingVisits ? "Open" : "Closed"}</td>
                <td className="px-4 py-3 text-ink-muted">{formatDateTime(p.updatedAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    <Link href={`/dashboard/projects/${p.id}`} className="text-brand underline underline-offset-4">
                      Edit<span className="sr-only"> {p.name}</span>
                    </Link>
                    <Link href={`/dashboard/projects/${p.id}/preview`} className="text-brand underline underline-offset-4">
                      Preview<span className="sr-only"> {p.name}</span>
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
