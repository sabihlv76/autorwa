"use server";

import type { ActionState } from "@/features/auth/actions/actionState";
import { newInvite } from "@/lib/auth/adminInvite";
import { canManageAdmins } from "@/lib/auth/adminPermissions";
import { requireAdminAction } from "@/lib/auth/requireAdmin";
import { inviteAdminSchema } from "@/lib/validation/admin";
import * as adminRepository from "@/repositories/adminRepository";
import * as auditLogRepository from "@/repositories/auditLogRepository";
import * as userRepository from "@/repositories/userRepository";

export type InviteAdminState = ActionState & { inviteUrl?: string; inviteeName?: string };

/** Opens a staff account and returns the link the invitee sets a password with. */
export async function inviteAdminAction(
  _prevState: InviteAdminState,
  formData: FormData,
): Promise<InviteAdminState> {
  const session = await requireAdminAction("admins");
  if (!session) return { success: false, error: "Unauthorized." };
  if (!canManageAdmins(session.admin.role)) {
    return { success: false, error: "Only a Super Admin can add new admins." };
  }

  const parsed = inviteAdminSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { success: false, fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { name, email, role } = parsed.data;

  // A customer's email can't be turned into a staff login from here: that
  // would hand someone else's account admin access.
  const taken = { success: false, fieldErrors: { email: ["An account with this email already exists."] } };
  if (await userRepository.findByEmail(email)) return taken;

  const invite = await newInvite();
  let created;
  try {
    created = await adminRepository.createInvitedAdmin({
      name,
      email,
      role,
      inviteTokenHash: invite.tokenHash,
      inviteTokenExpires: invite.expires,
      createdBy: session.admin.id,
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return taken;
    throw error;
  }

  await auditLogRepository.log({
    adminUserId: session.admin.id,
    action: "admin.invited",
    targetType: "user",
    targetId: created.id,
    metadata: { name, email, role },
  });

  return { success: true, inviteUrl: invite.url, inviteeName: name };
}
