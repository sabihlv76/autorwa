"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import type { ActionState } from "@/features/auth/actions/actionState";
import { hashInviteToken } from "@/lib/auth/adminInvite";
import { setAdminGateCookie } from "@/lib/auth/adminGate";
import { checkRateLimit } from "@/lib/rateLimiter";
import { acceptInviteSchema } from "@/lib/validation/admin";
import * as adminRepository from "@/repositories/adminRepository";
import * as auditLogRepository from "@/repositories/auditLogRepository";

const PASSWORD_HASH_ROUNDS = 12;
const INVALID_LINK = "This invite link is invalid or has expired. Ask your admin to resend the invite.";

/**
 * The invitee sets their password. A valid invite link stands in for the
 * secret admin URL, so it also sets the gate cookie before sending them to
 * the admin sign-in page.
 */
export async function acceptAdminInviteAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = acceptInviteSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { success: false, fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { token, password } = parsed.data;
  const tokenHash = hashInviteToken(token);

  const rateLimit = checkRateLimit(`accept-invite:${tokenHash}`, {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return { success: false, error: "Too many attempts. Please try again later." };
  }

  const invitee = await adminRepository.findInvite(tokenHash);
  if (!invitee || invitee.expired) return { success: false, error: INVALID_LINK };

  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
  if (!(await adminRepository.acceptInvite(tokenHash, passwordHash))) {
    return { success: false, error: INVALID_LINK };
  }

  await auditLogRepository.log({
    adminUserId: invitee.id,
    action: "admin.invite_accepted",
    targetType: "user",
    targetId: invitee.id,
    metadata: { name: invitee.name, email: invitee.email },
  });

  await setAdminGateCookie();
  redirect("/admin-signin?invited=1");
}
