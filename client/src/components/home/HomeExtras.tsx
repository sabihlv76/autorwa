"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";
import { FaqAccordion } from "@/components/shared/FaqAccordion";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { StepsSection } from "@/components/shared/StepsSection";

export function HowItWorks() {
  const { dictionary } = useLocale();
  const t = dictionary.howItWorks;
  return (
    <StepsSection
      eyebrow={t.eyebrow}
      title={t.title}
      subtitle={t.subtitle}
      steps={[
        { title: t.step1Title, description: t.step1Desc },
        { title: t.step2Title, description: t.step2Desc },
        { title: t.step3Title, description: t.step3Desc },
      ]}
    />
  );
}

export function HomeFaq() {
  const { dictionary } = useLocale();
  const t = dictionary.faq;
  const items = ([1, 2, 3, 4, 5, 6] as const).map((n) => ({
    question: t[`q${n}`],
    answer: t[`a${n}`],
  }));

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeading title={t.title} subtitle={t.subtitle} />
      <FaqAccordion items={items} />
      <p className="mt-6 text-center text-sm text-zinc-600">
        {t.stillQuestions}{" "}
        <Link href="/contact" className="font-semibold text-accent-dark hover:underline">
          {t.contactCta}
        </Link>
      </p>
    </section>
  );
}
