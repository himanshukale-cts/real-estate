import type { ReactNode } from "react";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/env";

export function AuthCard({
  title,
  description,
  children,
  footer,
  tone = "default",
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  tone?: "default" | "staff";
}) {
  return (
    <div>
      <div
        className={
          tone === "staff"
            ? "rounded-2xl border border-brand-strong bg-surface p-6 shadow-sm ring-4 ring-brand-soft sm:p-8"
            : "rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
        }
      >
        {tone === "staff" && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-brand">Staff access</p>
        )}
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        {description && <div className="mt-2 text-ink-muted">{description}</div>}
        {!isSupabaseConfigured() && (
          <p className="mt-4 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm">{NOT_CONFIGURED_MESSAGE}</p>
        )}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <div className="mt-6 space-y-2 text-center text-sm text-ink-muted">{footer}</div>}
    </div>
  );
}

export function FormSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-lg bg-sand" />
      ))}
      <div className="h-11 animate-pulse rounded-lg bg-sand" />
    </div>
  );
}

/** Reads a single string query param from a searchParams promise. */
export async function readParam(searchParams: Promise<Record<string, string | string[] | undefined>>, key: string) {
  const value = (await searchParams)[key];
  return typeof value === "string" ? value : "";
}
