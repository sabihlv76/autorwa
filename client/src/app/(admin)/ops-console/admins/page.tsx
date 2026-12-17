import { AdminTeamClient } from "@/components/admin/AdminTeamClient";
import { canManageAdmins } from "@/lib/auth/adminPermissions";
import { requireAdminPage } from "@/lib/auth/requireAdmin";
import * as adminRepository from "@/repositories/adminRepository";

export default async function AdminTeamPage() {
  const { admin } = await requireAdminPage("admins");
  const members = await adminRepository.listAdmins();

  return (
    <AdminTeamClient
      members={members}
      viewerId={admin.id}
      canManage={canManageAdmins(admin.role)}
    />
  );
}
