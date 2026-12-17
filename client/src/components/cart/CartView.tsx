"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ImportCtaBand } from "@/components/shared/ImportCtaBand";
import type { OrderGroup as OrderGroupType } from "@/types/cart";
import { OrderGroup } from "./OrderGroup";

export function CartView({
  group,
  defaultName,
}: {
  group: OrderGroupType | null;
  defaultName?: string;
}) {
  const { dictionary } = useLocale();

  if (!group) {
    return (
      <div>
        <h1 className="mb-4 text-xl font-bold text-black">{dictionary.cart.title}</h1>
        <div className="rounded-md border border-dashed border-zinc-300 p-8 text-center">
          <p className="text-sm text-zinc-500">{dictionary.cart.empty}</p>
          <Link
            href="/marketplace"
            className="mt-3 inline-block text-sm text-accent hover:underline"
          >
            {dictionary.cart.continueShopping}
          </Link>
          <ImportCtaBand compact />
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-black">{dictionary.cart.title}</h1>
      <OrderGroup group={group} defaultName={defaultName} />
    </div>
  );
}
