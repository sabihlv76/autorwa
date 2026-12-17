"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { ShipmentStatus } from "@/features/shipping/lib/options";
import type { AccountStatus, Role } from "@/types/user";
import { AvatarUploadField } from "./AvatarUploadField";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { SignOutButton } from "./SignOutButton";

export function AccountView({
  name,
  email,
  role,
  accountStatus,
  image,
  createdAt,
  hasPassword,
  imports = [],
}: {
  imports?: { id: string; reference: string; title: string; status: ShipmentStatus; createdAt: string }[];
  name: string;
  email: string;
  role: Role;
  accountStatus: AccountStatus;
  image?: string;
  createdAt: string;
  hasPassword: boolean;
}) {
  const { dictionary } = useLocale();
  const memberSince = new Date(createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-xl font-semibold text-black">{dictionary.account.title}</h1>

      <section className="mb-8 rounded-lg border border-zinc-200 p-5">
        <AvatarUploadField
          initialImage={image}
          label={dictionary.account.uploadPhoto}
          changeLabel={dictionary.account.changePhoto}
        />
      </section>

      <section className="mb-8 space-y-3 rounded-lg border border-zinc-200 p-5">
        <h2 className="text-base font-semibold text-black">{dictionary.account.details}</h2>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-zinc-500">{dictionary.auth.name}</dt>
            <dd className="text-black">{name}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">{dictionary.auth.email}</dt>
            <dd className="text-black">{email}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">{dictionary.account.role}</dt>
            <dd className="capitalize text-black">{role}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">{dictionary.account.accountStatus}</dt>
            <dd className="capitalize text-black">{accountStatus}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">{dictionary.account.memberSince}</dt>
            <dd className="text-black">{memberSince}</dd>
          </div>
        </dl>
      </section>

      {imports.length > 0 && (
        <section className="mb-8 rounded-lg border border-zinc-200 p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-black">{dictionary.account.myImports}</h2>
            <Link href="/shipping#request" className="text-sm font-semibold text-accent-dark hover:underline">
              {dictionary.services.importCta}
            </Link>
          </div>
          <ul className="divide-y divide-zinc-100">
            {imports.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-black">{item.title}</p>
                  <p className="font-mono text-xs text-zinc-400">{item.reference}</p>
                </div>
                <span className="shrink-0 rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent-dark">
                  {dictionary.shipping.status[item.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-8 rounded-lg border border-zinc-200 p-5">
        <ChangePasswordForm hasPassword={hasPassword} />
      </section>

      <SignOutButton />
    </div>
  );
}
