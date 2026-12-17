import Link from "next/link";

/**
 * KPI tile: label + value (+ optional link). No delta or sparkline — there is
 * no historical series to compare against, and we never invent one.
 */
export function StatTile({ label, value, href, hint }: { label: string; value: number; href?: string; hint?: string }) {
  const body = (
    <>
      <span className="block text-sm font-medium text-ink-muted">{label}</span>
      <span className="mt-2 block font-sans text-4xl font-semibold tabular-nums text-ink">
        {value.toLocaleString("en")}
      </span>
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </>
  );
  return (
    <li className="rounded-xl border border-line bg-surface">
      {href ? (
        <Link href={href} className="block h-full rounded-xl p-5 hover:bg-sand/60">
          {body}
        </Link>
      ) : (
        <div className="p-5">{body}</div>
      )}
    </li>
  );
}
