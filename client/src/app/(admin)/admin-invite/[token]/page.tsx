import Image from "next/image";
import { notFound } from "next/navigation";
import { hashInviteToken } from "@/lib/auth/adminInvite";
import * as adminRepository from "@/repositories/adminRepository";
import { AcceptInviteForm } from "./AcceptInviteForm";

// Where an invited admin sets their password. A link that never existed (or
// was already used) is a plain 404, like the rest of the admin area; a real
// one that ran out explains what to do next.
export default async function AdminInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await adminRepository.findInvite(hashInviteToken(token));
  if (!invite) notFound();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo.svg" alt="AUTORWA" width={132} height={40} className="mb-4 h-10 w-auto" priority />
          <h1 className="text-2xl font-bold text-black">Admin console</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {invite.expired
              ? "Set up your admin account"
              : `Welcome, ${invite.name.split(" ")[0]}. Set your password to activate your account.`}
          </p>
        </div>

        {invite.expired ? (
          <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-center text-sm text-red-600">
            This invite link has expired.
            <p className="mt-2 text-xs text-red-400">Ask your admin to resend the invite.</p>
          </div>
        ) : (
          <AcceptInviteForm token={token} email={invite.email} />
        )}
      </div>
    </div>
  );
}
