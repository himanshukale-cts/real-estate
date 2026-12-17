"use client";

import { useEffect, useState } from "react";

/**
 * Date input whose min/max follow the business timezone and lead time.
 * The bounds are computed after mount (reading the clock during prerender is
 * not allowed). This is a convenience only: the server/database rejects past
 * or too-soon dates regardless of what the browser sends.
 */
export function PreferredDateInput({
  id,
  name,
  timeZone,
  minLeadHours,
  maxDaysAhead,
  describedBy,
}: {
  id: string;
  name: string;
  timeZone: string;
  minLeadHours: number;
  maxDaysAhead: number;
  describedBy?: string;
}) {
  const [bounds, setBounds] = useState<{ min: string; max: string } | null>(null);

  useEffect(() => {
    const day = (ms: number) =>
      new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
    const now = Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock read must happen after mount
    setBounds({ min: day(now + minLeadHours * 3_600_000), max: day(now + maxDaysAhead * 86_400_000) });
  }, [timeZone, minLeadHours, maxDaysAhead]);

  return (
    <input
      id={id}
      name={name}
      type="date"
      required
      className="field"
      min={bounds?.min}
      max={bounds?.max}
      aria-describedby={describedBy}
    />
  );
}
