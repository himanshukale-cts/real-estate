import "./guard";

/* SAMPLE DATA — Phase 1 prototype only. All contact details are fictitious. */

export const ENQUIRY_STATUSES = ["new", "contacted", "closed"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  projectName: string | null;
  message: string;
  preferredContact: "phone" | "email" | "whatsapp";
  status: EnquiryStatus;
  createdAt: string;
};

export const DEMO_ENQUIRIES: Enquiry[] = [
  { id: "enq-1", name: "Sample Enquirer 1", email: "enquirer.1@example.com", phone: "+00 0000 000101", projectName: "Lakeview Heights", message: "Is a 3 bedroom unit with a lake-facing balcony available?", preferredContact: "phone", status: "new", createdAt: "2026-12-17T04:10:00Z" },
  { id: "enq-2", name: "Sample Enquirer 2", email: "enquirer.2@example.com", phone: null, projectName: null, message: "Do you have any projects planned in the East End?", preferredContact: "email", status: "new", createdAt: "2026-12-16T11:45:00Z" },
  { id: "enq-3", name: "Sample Enquirer 3", email: "enquirer.3@example.com", phone: "+00 0000 000103", projectName: "Orchard Park", message: "Please share the possession timeline for tower B.", preferredContact: "whatsapp", status: "contacted", createdAt: "2026-12-14T07:30:00Z" },
  { id: "enq-4", name: "Sample Enquirer 4", email: "enquirer.4@example.com", phone: "+00 0000 000104", projectName: "Hillcrest Towers", message: "What are the maintenance charges?", preferredContact: "phone", status: "closed", createdAt: "2026-12-02T09:00:00Z" },
  { id: "enq-5", name: "Sample Enquirer 5", email: "enquirer.5@example.com", phone: null, projectName: "Riverside Court", message: "When will site visits open for Riverside Court?", preferredContact: "email", status: "contacted", createdAt: "2026-12-12T15:20:00Z" },
];
