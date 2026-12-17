/**
 * Site-wide settings.
 *
 * Values in square brackets or set to `null` are placeholders that the client
 * must supply before launch. The UI shows an explicit "not yet configured"
 * state for nulls instead of inventing contact details.
 */
export const siteConfig = {
  name: "[Developer Name]",
  tagline: "Residential projects by a single, accountable developer",

  /** E.164 format, e.g. "+15551234567". `null` = not yet supplied. */
  phone: null as string | null,
  /** Digits only, international format, for wa.me links. `null` = not yet supplied. */
  whatsapp: null as string | null,
  /** Public enquiry email shown on the site. `null` = not yet supplied. */
  email: null as string | null,
  officeAddress: null as string | null,

  /**
   * ASSUMPTION TO CONFIRM: business timezone used for visit scheduling and display.
   * Will move to the `app_settings` table in Phase 2.
   */
  businessTimezone: "Asia/Kolkata",

  /** ASSUMPTION TO CONFIRM: visiting hours (24h, business timezone) and slot length. */
  visiting: {
    firstSlot: "10:00",
    lastSlot: "17:30",
    slotMinutes: 30,
    minLeadHours: 24,
    maxDaysAhead: 60,
  },
} as const;

export function whatsappHref(number: string, message?: string) {
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number.replace(/\D/g, "")}${text}`;
}
