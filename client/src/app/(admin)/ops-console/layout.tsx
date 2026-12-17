import { AdminBottomNav } from "@/components/admin/AdminBottomNav";
import { AdminTopNav } from "@/components/admin/AdminTopNav";
import { allowedPages, roleLabel } from "@/lib/auth/adminPermissions";
import { requireAdminPage } from "@/lib/auth/requireAdmin";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { admin } = await requireAdminPage();
  const pages = allowedPages(admin.role);

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-zinc-50">
      <AdminTopNav
        pages={pages}
        adminName={admin.name}
        roleLabel={roleLabel(admin.role)}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 md:pb-6">
        {children}
      </main>
      <AdminBottomNav pages={pages} />
    </div>
  );
}
