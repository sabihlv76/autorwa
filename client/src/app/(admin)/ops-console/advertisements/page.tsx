import { AdvertisementsAdminClient } from "@/components/admin/AdvertisementsAdminClient";
import { requireAdminPage } from "@/lib/auth/requireAdmin";
import * as advertisementRepository from "@/repositories/advertisementRepository";

export default async function AdminAdvertisementsPage() {
  await requireAdminPage("advertisements");
  const ads = await advertisementRepository.listAll();

  return <AdvertisementsAdminClient ads={ads} />;
}
