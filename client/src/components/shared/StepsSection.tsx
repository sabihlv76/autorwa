import { SectionHeading } from "./SectionHeading";

/** Numbered steps in a row: "how it works". */
export function StepsSection({
  eyebrow,
  title,
  subtitle,
  steps,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  steps: { title: string; description: string }[];
}) {
  const columns = steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <ol className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${columns}`}>
        {steps.map((step, index) => (
          <li key={step.title} className="relative rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-sm font-bold text-white">
              {index + 1}
            </span>
            <h3 className="mt-4 text-base font-bold text-black">{step.title}</h3>
            <p className="mt-1 text-sm text-zinc-600">{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
