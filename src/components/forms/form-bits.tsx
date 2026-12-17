"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonClasses } from "@/components/ui/button";

/** Submit button that disables itself while the action runs (prevents double submits). */
export function SubmitButton({
  children,
  pendingLabel = "Please wait…",
  variant = "primary",
  className = "",
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={buttonClasses(variant, "md", className)}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Form-level message. Errors are announced and focused so keyboard and screen-reader users notice them. */
export function FormMessage({ status, message }: { status: "idle" | "error" | "success"; message?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message && status === "error") ref.current?.focus();
  }, [message, status]);
  if (!message) return null;
  const tone =
    status === "error" ? "border-danger/40 bg-danger-soft text-ink" : "border-brand/30 bg-brand-soft text-ink";
  return (
    <p ref={ref} tabIndex={-1} role={status === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${tone}`}>
      {message}
    </p>
  );
}

/** Label + control + inline error, wired with aria-invalid / aria-describedby. */
export function FormField({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: (aria: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {optional && <span className="font-normal text-ink-muted"> (optional)</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
