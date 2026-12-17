import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";

/** How long an invite link works for. */
export const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * A fresh invite: the plain token goes only into the link, the database keeps
 * its hash. There's no email provider yet, so the link is shown to the Super
 * Admin to pass on.
 */
export async function newInvite(): Promise<{ url: string; tokenHash: string; expires: Date }> {
  const token = randomBytes(32).toString("hex");
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  return {
    url: `${protocol}://${host}/admin-invite/${token}`,
    tokenHash: hashInviteToken(token),
    expires: new Date(Date.now() + INVITE_TTL_MS),
  };
}
