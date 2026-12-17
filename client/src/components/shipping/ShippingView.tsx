"use client";

import { AmbientBackground } from "@/components/layout/AmbientBackground";
import { useLocale } from "@/components/providers/LocaleProvider";
import { FaqAccordion } from "@/components/shared/FaqAccordion";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { StepsSection } from "@/components/shared/StepsSection";
import { buildWhatsAppUrl, supportWhatsAppDigits } from "@/lib/whatsapp";
import { ShipmentRequestForm } from "./ShipmentRequestForm";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ShippingView() {
  const { dictionary } = useLocale();
  const t = dictionary.shipping;
  const whatsappDigits = supportWhatsAppDigits();

  const whatCards = [
    { icon: "M3 13l2-6h14l2 6M5 13v5h2m12-5v5h-2M5 13h14M7 18h10", title: t.whatCarsTitle, description: t.whatCarsDesc },
    {
      icon: "M14.7 6.3a1 1 0 0 0 1.4 1.4l1.6-1.6a4 4 0 0 1-5.4 5.4L4.7 19a2 2 0 0 1-2.8-2.8l7.5-7.5a4 4 0 0 1 5.4-5.4Z",
      title: t.whatPartsTitle,
      description: t.whatPartsDesc,
    },
    { icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z", title: t.whatOtherTitle, description: t.whatOtherDesc },
  ];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-zinc-200 bg-gradient-to-b from-zinc-50 to-white">
        <AmbientBackground />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-accent/25 via-purple-400/15 to-accent/25 opacity-50 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 lg:py-20">
          <span className="animate-fade-in-up inline-flex items-center rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent-dark">
            {t.heroEyebrow}
          </span>
          <h1
            className="animate-fade-in-up mt-4 text-3xl font-extrabold tracking-tight text-black sm:text-4xl lg:text-5xl"
            style={{ animationDelay: "80ms" }}
          >
            {t.heroTitle}
          </h1>
          <p className="animate-fade-in-up mx-auto mt-4 max-w-xl text-base text-zinc-600" style={{ animationDelay: "160ms" }}>
            {t.heroSubtitle}
          </p>
          <div
            className="animate-fade-in-up mt-8 flex flex-wrap items-center justify-center gap-3"
            style={{ animationDelay: "240ms" }}
          >
            <a
              href="#request"
              className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-accent-dark"
            >
              {t.ctaRequest}
            </a>
            {whatsappDigits && (
              <a
                href={buildWhatsAppUrl(whatsappDigits, t.whatsappQuestion)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-black transition-transform hover:-translate-y-0.5 hover:border-black"
              >
                {t.ctaWhatsApp}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SectionHeading title={t.whatTitle} subtitle={t.whatSubtitle} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {whatCards.map((card) => (
            <div key={card.title} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent-dark">
                <Icon d={card.icon} />
              </span>
              <h3 className="mt-4 text-base font-bold text-black">{card.title}</h3>
              <p className="mt-1 text-sm text-zinc-600">{card.description}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-zinc-500">{t.originsNote}</p>
      </section>

      <StepsSection
        title={t.stepsTitle}
        subtitle={t.stepsSubtitle}
        steps={[
          { title: t.step1Title, description: t.step1Desc },
          { title: t.step2Title, description: t.step2Desc },
          { title: t.step3Title, description: t.step3Desc },
          { title: t.step4Title, description: t.step4Desc },
        ]}
      />

      <section id="request" className="mx-auto max-w-7xl scroll-mt-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]">
          <aside className="h-fit rounded-2xl bg-black p-6 text-white lg:sticky lg:top-6">
            <h2 className="text-xl font-extrabold tracking-tight">{t.formTitle}</h2>
            <p className="mt-2 text-sm text-zinc-300">{t.formSubtitle}</p>
            <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-zinc-400">{t.tipsTitle}</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-zinc-200">
              {[t.tip1, t.tip2, t.tip3, t.tip4].map((tip) => (
                <li key={tip} className="flex gap-2">
                  <CheckIcon />
                  {tip}
                </li>
              ))}
            </ul>
          </aside>
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
            <ShipmentRequestForm />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <SectionHeading title={t.faqTitle} />
        <FaqAccordion
          items={[
            { question: t.faqQ1, answer: t.faqA1 },
            { question: t.faqQ2, answer: t.faqA2 },
            { question: t.faqQ3, answer: t.faqA3 },
            { question: t.faqQ4, answer: t.faqA4 },
          ]}
        />
      </section>
    </div>
  );
}
