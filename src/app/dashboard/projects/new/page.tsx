import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProjectEditor } from "@/components/dashboard/project-editor";
import { getAmenityOptions } from "@/lib/data/dashboard";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  const amenities = await getAmenityOptions();
  return (
    <>
      <PageHeader title="New project" description="New projects start as drafts and are not visible to visitors until published." />
      <ProjectEditor project={null} amenities={amenities} />
    </>
  );
}
