export function PolicyPlaceholder({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-4xl font-semibold tracking-tight">{title}</h1>
      <div className="mt-6 rounded-xl border border-dashed border-warning/60 bg-warning-soft p-5">
        <p className="font-semibold">Text to be supplied by the client</p>
        <p className="mt-1 text-sm">
          This page must contain the developer&apos;s approved, legally reviewed text before launch. It is
          expected to cover:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
