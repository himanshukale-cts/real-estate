import { siteConfig } from "@/config/site";

const tz = siteConfig.businessTimezone;

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: tz,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: tz,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: tz,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const isoDayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: tz,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day (yyyy-mm-dd) of an instant in the business timezone. */
export function businessDay(iso: string) {
  return isoDayFmt.format(new Date(iso));
}

export function formatDate(iso: string) {
  return dateFmt.format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return dateTimeFmt.format(new Date(iso));
}

/** "Wed 20 Jan 2027, 10:30–11:00" in the business timezone. */
export function formatTimeRange(range: { start: string; end: string }) {
  return `${formatDate(range.start)}, ${timeFmt.format(new Date(range.start))}–${timeFmt.format(
    new Date(range.end),
  )}`;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Visiting-hour slots ("10:00", "10:30", ...) from site config. */
export function visitSlots(): string[] {
  const { firstSlot, lastSlot, slotMinutes } = siteConfig.visiting;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const out: string[] = [];
  for (let m = toMin(firstSlot); m <= toMin(lastSlot); m += slotMinutes) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return out;
}

export const TIMEZONE_LABEL = tz;
