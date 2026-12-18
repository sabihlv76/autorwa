"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPriceIn } from "@/lib/currency";
import { pickBookingWhatsAppContact } from "@/lib/whatsapp";
import type { Product } from "@/types/product";

/**
 * How a customer reaches Autorwa about a listing: a pre-filled WhatsApp
 * message to one of Autorwa's booking numbers (Rwanda or Dubai), picked at
 * random so bookings split across both, or a call booking. The WhatsApp
 * button is hidden while no booking number is set.
 *
 * The random pick is deferred to a post-mount effect (not computed during
 * render) so the server-rendered HTML and the first client render match —
 * picking it inline would make this component hydrate differently on the
 * client than what the server sent, which React flags as a hydration
 * mismatch. The button simply appears a moment after the page loads.
 */
export function ContactCard({ product }: { product: Product }) {
  const { dictionary } = useLocale();
  const { currency } = useCurrency();

  const [whatsappDigits, setWhatsappDigits] = useState<string | null>(null);
  useEffect(() => {
    setWhatsappDigits(pickBookingWhatsAppContact()?.digits ?? null);
  }, []);

  const productUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/products/${product.slug}`;
  const priceLabel = formatPriceIn(product.price, product.currency, currency);

  const message =
    product.type === "vehicle"
      ? [
          dictionary.whatsapp.vehicleGreeting,
          "",
          `${dictionary.whatsapp.vehicleLabel}: ${product.title}`,
          `${dictionary.whatsapp.yearLabel}: ${product.year}`,
          `${dictionary.whatsapp.priceLabel}: ${priceLabel}`,
          `${dictionary.whatsapp.idLabel}: ${product.id}`,
          `${dictionary.whatsapp.linkLabel}: ${productUrl}`,
          "",
          dictionary.whatsapp.closing,
        ].join("\n")
      : `Hi, I'm interested in "${product.title}" on Autorwa.`;

  return (
    <div className="rounded-md border border-zinc-200 bg-white p-4">
      <p className="font-semibold text-black">Autorwa</p>

      {whatsappDigits && (
        <a
          href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 block w-full rounded-md bg-accent px-3 py-2 text-center text-sm font-semibold text-white hover:bg-accent-dark"
        >
          {product.type === "vehicle"
            ? dictionary.specs.requestThisCar
            : dictionary.specs.chatOnWhatsApp}
        </a>
      )}
      <Link
        href={`/book-call?productId=${product.id}`}
        className="mt-2 block w-full rounded-md border border-zinc-300 px-3 py-2 text-center text-sm font-medium text-black hover:border-black"
      >
        {dictionary.specs.bookCall}
      </Link>
    </div>
  );
}
