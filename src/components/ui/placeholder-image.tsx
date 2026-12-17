/**
 * Honest stand-in for imagery that hasn't been supplied. It never pretends to
 * be a photo: it is labelled, and announced to screen readers via the alt text
 * the real image will eventually use.
 */
export function PlaceholderImage({
  label,
  caption,
  aspect = "aspect-[4/3]",
  className = "",
}: {
  label: string;
  caption?: string;
  aspect?: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative flex ${aspect} w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-sand ${className}`}
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, transparent 0 14px, rgb(0 0 0 / 0.035) 14px 15px)",
      }}
    >
      <div className="px-4 text-center text-ink-muted">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-2 size-8" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="2" />
          <path d="m21 16-5-5-9 9" />
        </svg>
        <p className="text-sm font-medium">{caption ?? "Image to be supplied"}</p>
      </div>
    </div>
  );
}
