"use client";

import { useId, useRef, useState, type ReactNode } from "react";

/**
 * Phase 1 form wrapper. Native validation runs as normal; on a valid submit
 * nothing is sent anywhere — the user is told so explicitly. Phase 2+ forms
 * replace this with Server Actions.
 */
export function PrototypeForm({
  children,
  notice = "Prototype only — this form is not connected, so nothing was saved or sent.",
  className = "",
  ariaLabel,
}: {
  children: ReactNode;
  notice?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const [submitted, setSubmitted] = useState(false);
  const statusId = useId();
  const statusRef = useRef<HTMLParagraphElement>(null);

  return (
    <form
      aria-label={ariaLabel}
      aria-describedby={submitted ? statusId : undefined}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        requestAnimationFrame(() => statusRef.current?.focus());
      }}
    >
      {children}
      <p
        id={statusId}
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className={
          submitted
            ? "mt-4 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-ink"
            : "sr-only"
        }
      >
        {submitted ? notice : ""}
      </p>
    </form>
  );
}
