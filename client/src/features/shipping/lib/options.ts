// The fixed choices of a shipment (import) request. Pure, so the form, the
// server and the admin console all share one list.

export const SHIPMENT_CATEGORIES = ["vehicle", "spare_part", "other"] as const;
export type ShipmentCategory = (typeof SHIPMENT_CATEGORIES)[number];

export const SHIPMENT_ORIGINS = ["any", "japan", "uae", "china", "usa", "europe", "other"] as const;
export type ShipmentOrigin = (typeof SHIPMENT_ORIGINS)[number];

export const SHIPMENT_METHODS = ["advise", "sea", "air"] as const;
export type ShipmentMethod = (typeof SHIPMENT_METHODS)[number];

export const SHIPMENT_STATUSES = [
  "received",
  "reviewing",
  "quoted",
  "confirmed",
  "shipping",
  "delivered",
  "cancelled",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

/** Limits on the photos a customer attaches, checked in the browser and again on the server. */
export const SHIPMENT_IMAGE_LIMITS = {
  minCount: 1,
  maxCount: 5,
  /** Per photo, after the browser has scaled it down. */
  maxBytes: 2 * 1024 * 1024,
  /** All photos together: keeps the request under Vercel's ~4.5 MB body cap. */
  maxTotalBytes: 4 * 1024 * 1024,
  types: ["image/jpeg", "image/png", "image/webp"],
} as const;
