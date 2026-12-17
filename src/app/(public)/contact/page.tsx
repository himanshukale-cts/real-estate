import type { Metadata } from "next";
import { ContactActions } from "@/components/site/contact-actions";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_24rem]">
      <section aria-labelledby="contact-heading">
        <h1 id="contact-heading" className="font-display text-4xl font-semibold tracking-tight">Contact us</h1>
        <p className="mb-8 mt-2 max-w-prose text-ink-muted">
          Send a general question — no account needed. To book a site visit, open a project and choose
          “Request a site visit”.
        </p>
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <EnquiryForm idPrefix="contact-enq" />
        </div>
      </section>
      <aside aria-labelledby="direct-heading" className="space-y-6">
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 id="direct-heading" className="font-display text-xl font-semibold">Call or message</h2>
          <div className="mt-3">
            <ContactActions layout="stack" />
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-display text-xl font-semibold">Sales office</h2>
          <p className="mt-2 text-ink-muted">{siteConfig.officeAddress ?? "Address and opening hours to be supplied."}</p>
        </section>
      </aside>
    </div>
  );
}
