import type { Metadata } from "next";
import { PolicyPlaceholder } from "@/components/site/policy-placeholder";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <PolicyPlaceholder
      title="Terms of use"
      items={[
        "Project information is indicative and subject to change",
        "Site visit requests are preferences until confirmed by the team",
        "Account responsibilities and acceptable use",
        "Applicable regulatory disclosures for advertised projects",
      ]}
    />
  );
}
