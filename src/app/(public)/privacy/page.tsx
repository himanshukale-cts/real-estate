import type { Metadata } from "next";
import { PolicyPlaceholder } from "@/components/site/policy-placeholder";

export const metadata: Metadata = { title: "Privacy notice" };

export default function PrivacyPage() {
  return (
    <PolicyPlaceholder
      title="Privacy notice"
      items={[
        "What personal data is collected (account, visit requests, enquiries) and why",
        "Who receives it (sales team, email provider, hosting and database providers)",
        "How long it is kept and how to request access, correction or deletion",
        "Contact details for privacy questions",
        "Requirements of the applicable data-protection law",
      ]}
    />
  );
}
