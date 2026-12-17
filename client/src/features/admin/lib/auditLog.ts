import type { AuditLogFilters } from "@/repositories/auditLogRepository";

const ACTION_LABELS: Record<string, string> = {
  "admin.invited": "Invited an admin",
  "admin.invite_resent": "Resent an admin invite",
  "admin.invite_accepted": "Accepted an admin invite",
  "admin.role_changed": "Changed an admin's role",
  "admin.deactivated": "Deactivated an admin",
  "admin.reactivated": "Reactivated an admin",
  "advertisement.create": "Created an advertisement",
  "advertisement.update": "Edited an advertisement",
  "advertisement.delete": "Deleted an advertisement",
  "callBooking.statusUpdate": "Updated a call booking",
  "product.create": "Added a listing",
  "product.update": "Edited a listing",
  "product.delete": "Deleted a listing",
  "user.accountStatusUpdate": "Changed a user's status",
  "whatsappOrder.statusUpdate": "Updated an order",
};

/** A readable name for an action; unknown ones become "Area › Some action". */
export function actionLabel(action: string): string {
  return (
    ACTION_LABELS[action] ??
    action
      .replace(".", " › ")
      .replace(/_/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

/** What the entry was about, e.g. the listing's title or the admin's name. */
export function auditSubject(entry: { targetType: string; metadata?: Record<string, unknown> }): string {
  const meta = entry.metadata ?? {};
  const named = meta.name ?? meta.title;
  return typeof named === "string" && named ? named : entry.targetType;
}

/** Short facts worth a badge: what changed, the new status, the kind of listing. */
export function auditPills(metadata?: Record<string, unknown>): string[] {
  if (!metadata) return [];
  const pills: string[] = [];
  if (metadata.from !== undefined && metadata.to !== undefined) pills.push(`${metadata.from} → ${metadata.to}`);
  if (typeof metadata.role === "string") pills.push(`Role: ${metadata.role}`);
  if (typeof metadata.status === "string") pills.push(`Status: ${metadata.status}`);
  if (typeof metadata.type === "string") pills.push(metadata.type.replace(/_/g, " "));
  if (typeof metadata.position === "string") pills.push(`Position: ${metadata.position}`);
  return pills.map((pill) => pill.replace(/_/g, " "));
}

export type AuditSearchParams = {
  page?: string;
  action?: string;
  actor?: string;
  from?: string;
  to?: string;
  q?: string;
};

export function parseAuditFilters(params: AuditSearchParams): AuditLogFilters {
  return {
    action: params.action || undefined,
    actorId: params.actor || undefined,
    from: params.from || undefined,
    to: params.to || undefined,
    q: params.q?.trim() || undefined,
  };
}

/** The filters as a query string (no page), for links and the CSV export. */
export function auditFilterQuery(params: AuditSearchParams): string {
  const query = new URLSearchParams();
  for (const key of ["action", "actor", "from", "to", "q"] as const) {
    const value = params[key]?.trim();
    if (value) query.set(key, value);
  }
  return query.toString();
}
