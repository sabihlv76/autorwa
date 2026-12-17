"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { useLocale } from "@/components/providers/LocaleProvider";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ICONS = {
  buy: "M3 13l2-6h14l2 6M5 13v5h2m12-5v5h-2M5 13h14M7 18h10M7.5 15.5h.01M16.5 15.5h.01",
  rent: "M4 6h16v14H4V6Zm0 4h16M8 3v4m8-4v4m-5 7h4",
  parts: "M14.7 6.3a1 1 0 0 0 1.4 1.4l1.6-1.6a4 4 0 0 1-5.4 5.4L4.7 19a2 2 0 0 1-2.8-2.8l7.5-7.5a4 4 0 0 1 5.4-5.4Z",
  import: "M3 7l9-4 9 4v10l-9 4-9-4V7Zm0 0l9 4 9-4M12 11v10",
  sell: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19l1-5.8-4.3-4.1 5.9-.9L12 3Z",
};

function ServiceCard({
  icon,
  title,
  description,
  cta,
  href,
  badge,
  highlight = false,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  cta: string;
  href: string;
  badge?: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group relative flex h-full flex-col rounded-2xl border p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        highlight ? "border-accent/40 bg-orange-50" : "border-zinc-200 bg-white"
      }`}
    >
      {badge && (
        <span className="absolute right-4 top-4 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
          {badge}
        </span>
      )}
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent-dark">
        {icon}
      </span>
      <h3 className="mt-4 text-base font-bold text-black">{title}</h3>
      <p className="mt-1 flex-1 text-sm text-zinc-600">{description}</p>
      <span className="mt-4 text-sm font-semibold text-accent-dark group-hover:underline">{cta} →</span>
    </Link>
  );
}

export function ServicesSection() {
  const { dictionary } = useLocale();
  const t = dictionary.services;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <ServiceCard icon={<Icon d={ICONS.buy} />} title={t.buyTitle} description={t.buyDesc} cta={t.buyCta} href="/marketplace?type=vehicle" />
        <ServiceCard icon={<Icon d={ICONS.rent} />} title={t.rentTitle} description={t.rentDesc} cta={t.rentCta} href="/marketplace?type=vehicle&rentalOption=rent" />
        <ServiceCard icon={<Icon d={ICONS.parts} />} title={t.partsTitle} description={t.partsDesc} cta={t.partsCta} href="/marketplace?type=spare_part" />
        <ServiceCard icon={<Icon d={ICONS.import} />} title={t.importTitle} description={t.importDesc} cta={t.importCta} href="/shipping" badge={t.newBadge} highlight />
        <ServiceCard icon={<Icon d={ICONS.sell} />} title={t.sellTitle} description={t.sellDesc} cta={t.sellCta} href="/book-call" />
      </div>
    </section>
  );
}
