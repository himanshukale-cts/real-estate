import type { ReactNode } from "react";

/** Label + optional hint wrapper. Give the control `id={htmlFor}` and `aria-describedby={`${htmlFor}-hint`}` when a hint is set. */
export function Field({
  label,
  htmlFor,
  hint,
  optional,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {optional && <span className="font-normal text-ink-muted"> (optional)</span>}
      </label>
      {children}
      {hint && (
        <p id={`${htmlFor}-hint`} className="mt-1.5 text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Fieldset({ legend, children, description }: { legend: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <legend className="px-1 font-display text-lg font-semibold text-ink">{legend}</legend>
      {description && <p className="mb-4 text-sm text-ink-muted">{description}</p>}
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}
