"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";

/**
 * "Can't find it? We'll import it" — shown where a customer has just failed
 * to find something (no search results, an empty cart) and on the home page.
 */
export function ImportCtaBand({ compact = false }: { compact?: boolean }) {
  const { dictionary } = useLocale();
  const t = dictionary.importBand;

  if (compact) {
    return (
      <div className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-accent/20 bg-orange-50 px-5 py-4 text-center sm:flex-row sm:text-left">
        <p className="flex-1 text-sm text-zinc-700">
          <span className="font-semibold text-black">{t.title}</span> {t.subtitle}
        </p>
        <Link
          href="/shipping#request"
          className="shrink-0 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dark"
        >
          {t.cta}
        </Link>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-black px-6 py-10 text-center sm:px-12 sm:text-left">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/40 blur-3xl"
        />
        <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <div className="max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{t.title}</h2>
            <p className="mt-2 text-base text-zinc-300">{t.subtitle}</p>
          </div>
          <Link
            href="/shipping#request"
            className="shrink-0 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-accent-dark"
          >
            {t.cta}
          </Link>
        </div>
      </div>
    </section>
  );
}
