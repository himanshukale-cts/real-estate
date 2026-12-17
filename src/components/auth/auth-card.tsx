import type { ReactNode } from "react";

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
        <div className="mt-6">{children}</div>
      </div>
      {footer && <div className="mt-6 space-y-2 text-center text-sm text-ink-muted">{footer}</div>}
    </div>
  );
}

export const AUTH_PROTOTYPE_NOTICE =
  "Prototype only — authentication is not connected yet (Phase 2). Nothing was submitted.";
