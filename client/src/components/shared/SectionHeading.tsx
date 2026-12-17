/** Small eyebrow, a short headline and a one-line subtitle, centred. */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mx-auto mb-8 max-w-2xl text-center">
      {eyebrow && (
        <span className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent-dark">
          {eyebrow}
        </span>
      )}
      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-black sm:text-3xl">{title}</h2>
      {subtitle && <p className="mt-2 text-base text-zinc-600">{subtitle}</p>}
    </div>
  );
}
