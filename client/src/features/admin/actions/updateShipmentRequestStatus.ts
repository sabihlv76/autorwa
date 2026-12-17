"use server";

import { requireAdminAction } from "@/lib/auth/requireAdmin";
import { shipmentStatusField } from "@/lib/validation/shipment";
import type { ShipmentStatus } from "@/features/shipping/lib/options";
import * as auditLogRepository from "@/repositories/auditLogRepository";
import * as shipmentRequestRepository from "@/repositories/shipmentRequestRepository";

export async function updateShipmentRequestStatusAction(
  requestId: string,
  status: ShipmentStatus,
): Promise<{ success: boolean; error?: string }> {
  const session = await requireAdminAction("shipments");
  if (!session) return { success: false, error: "Unauthorized." };

  const parsed = shipmentStatusField.safeParse(status);
  if (!parsed.success) return { success: false, error: "Unknown status." };

  const updated = await shipmentRequestRepository.updateStatus(requestId, parsed.data);
  if (!updated) return { success: false, error: "Request not found." };

  await auditLogRepository.log({
    adminUserId: session.admin.id,
    action: "shipmentRequest.statusUpdate",
    targetType: "shipmentRequest",
    targetId: requestId,
    metadata: { title: updated.title, status: parsed.data },
  });

  return { success: true };
}
