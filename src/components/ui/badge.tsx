import type { ReactNode } from "react";

export type Tone = "neutral" | "brand" | "accent" | "info" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-sand text-ink",
  brand: "bg-brand-soft text-brand-strong",
  accent: "bg-accent-soft text-accent",
  info: "bg-info-soft text-info",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function SampleBadge() {
  return <Badge tone="warning">Sample</Badge>;
}
