import { buttonClasses } from "@/components/ui/button";
import { siteConfig, whatsappHref } from "@/config/site";

/**
 * Call / WhatsApp / email links. Available without login. WhatsApp is a
 * user-initiated wa.me link only — no automated messaging. When a number has
 * not been supplied, we say so instead of showing a made-up one.
 */
export function ContactActions({ projectName, layout = "row" }: { projectName?: string; layout?: "row" | "stack" }) {
  const { phone, whatsapp, email } = siteConfig;
  const message = projectName ? `Hello, I'm interested in ${projectName}.` : "Hello, I have a question about your projects.";
  const missing = [!phone && "phone", !whatsapp && "WhatsApp", !email && "email"].filter(Boolean);

  return (
    <div>
      <ul className={layout === "row" ? "flex flex-wrap gap-2" : "flex flex-col gap-2"}>
        {phone && (
          <li>
            <a href={`tel:${phone}`} className={buttonClasses("secondary", "md", "w-full")}>
              Call {phone}
            </a>
          </li>
        )}
        {whatsapp && (
          <li>
            <a href={whatsappHref(whatsapp, message)} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "md", "w-full")}>
              WhatsApp<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        )}
        {email && (
          <li>
            <a href={`mailto:${email}`} className={buttonClasses("secondary", "md", "w-full")}>
              Email us
            </a>
          </li>
        )}
      </ul>
      {missing.length > 0 && (
        <p className="mt-2 rounded-lg border border-dashed border-line-strong px-3 py-2 text-sm text-ink-muted">
          Contact {missing.join(", ")} not yet configured — the developer will supply these before launch.
        </p>
      )}
    </div>
  );
}
