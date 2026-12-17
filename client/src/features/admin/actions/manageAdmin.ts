"use server";

import { newInvite } from "@/lib/auth/adminInvite";
import { canManageAdmins, type AdminRole } from "@/lib/auth/adminPermissions";
import { requireAdminAction, type AdminSession } from "@/lib/auth/requireAdmin";
import { adminRoleField } from "@/lib/validation/admin";
import * as adminRepository from "@/repositories/adminRepository";
import * as auditLogRepository from "@/repositories/auditLogRepository";
import * as userRepository from "@/repositories/userRepository";

type Result = { success: boolean; error?: string };

/** The caller is a Super Admin and the target is another staff account. */
async function loadTarget(
  targetId: string,
  { allowSelf = false }: { allowSelf?: boolean } = {},
): Promise<
  | { ok: true; session: AdminSession; target: adminRepository.AdminContext }
  | { ok: false; error: string }
> {
  const session = await requireAdminAction("admins");
  if (!session) return { ok: false, error: "Unauthorized." };
  if (!canManageAdmins(session.admin.role)) {
    return { ok: false, error: "Only a Super Admin can manage admins." };
  }
  if (!allowSelf && targetId === session.admin.id) {
    return { ok: false, error: "You can't change your own access. Ask another Super Admin to do this." };
  }
  const target = await adminRepository.findAdminContext(targetId);
  if (!target) return { ok: false, error: "Admin not found." };
  return { ok: true, session, target };
}

/** Never leave the team without an active Super Admin. */
async function isLastActiveSuperAdmin(target: adminRepository.AdminContext): Promise<boolean> {
  if (target.role !== "super_admin" || target.accountStatus !== "active") return false;
  return (await adminRepository.countOtherActiveSuperAdmins(target.id)) === 0;
}

export async function changeAdminRoleAction(targetId: string, role: AdminRole): Promise<Result> {
  const parsedRole = adminRoleField.safeParse(role);
  if (!parsedRole.success) return { success: false, error: "Invalid role." };

  const loaded = await loadTarget(targetId);
  if (!loaded.ok) return { success: false, error: loaded.error };
  const { session, target } = loaded;
  if (target.role === parsedRole.data) return { success: true };
  if (parsedRole.data !== "super_admin" && (await isLastActiveSuperAdmin(target))) {
    return { success: false, error: "Cannot remove the last active Super Admin." };
  }

  await adminRepository.updateRole(targetId, parsedRole.data);
  await auditLogRepository.log({
    adminUserId: session.admin.id,
    action: "admin.role_changed",
    targetType: "user",
    targetId,
    metadata: { name: target.name, email: target.email, from: target.role, to: parsedRole.data },
  });
  return { success: true };
}

/** Deactivating takes effect on their next request: requireAdmin re-reads the account. */
export async function setAdminActiveAction(targetId: string, active: boolean): Promise<Result> {
  const loaded = await loadTarget(targetId);
  if (!loaded.ok) return { success: false, error: loaded.error };
  const { session, target } = loaded;
  const isActive = target.accountStatus === "active";
  if (isActive === active) return { success: true };
  if (!active && (await isLastActiveSuperAdmin(target))) {
    return { success: false, error: "Cannot deactivate the last active Super Admin." };
  }

  await userRepository.updateAccountStatus(targetId, active ? "active" : "suspended");
  await auditLogRepository.log({
    adminUserId: session.admin.id,
    action: active ? "admin.reactivated" : "admin.deactivated",
    targetType: "user",
    targetId,
    metadata: { name: target.name, email: target.email },
  });
  return { success: true };
}

/** A new link for an invite that hasn't been accepted; the old link stops working. */
export async function resendAdminInviteAction(
  targetId: string,
): Promise<Result & { inviteUrl?: string }> {
  const loaded = await loadTarget(targetId);
  if (!loaded.ok) return { success: false, error: loaded.error };
  const { session, target } = loaded;
  if (await adminRepository.hasPassword(targetId)) {
    return { success: false, error: "This admin has already set up their account." };
  }

  const invite = await newInvite();
  await adminRepository.renewInvite(targetId, invite.tokenHash, invite.expires);
  await auditLogRepository.log({
    adminUserId: session.admin.id,
    action: "admin.invite_resent",
    targetType: "user",
    targetId,
    metadata: { name: target.name, email: target.email },
  });
  return { success: true, inviteUrl: invite.url };
}
