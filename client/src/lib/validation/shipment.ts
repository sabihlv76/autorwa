import { z } from "zod";
import {
  SHIPMENT_CATEGORIES,
  SHIPMENT_METHODS,
  SHIPMENT_ORIGINS,
  SHIPMENT_STATUSES,
} from "@/features/shipping/lib/options";
import { phoneSchema } from "./common";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

/** The text fields of a shipment request; the photos are checked separately. */
export const shipmentRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    phone: phoneSchema,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    category: z.enum(SHIPMENT_CATEGORIES),
    title: z.string().trim().min(3).max(120),
    specification: z.string().trim().min(30).max(3000),
    quantity: z.coerce.number().int().min(1).max(1000).default(1),
    budgetAmount: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value ? Number(value.replace(/[\s,]/g, "")) : undefined))
      .refine((value) => value === undefined || (Number.isFinite(value) && value > 0), "Enter a valid budget"),
    budgetCurrency: z.enum(["RWF", "USD"]).default("RWF"),
    origin: z.enum(SHIPMENT_ORIGINS).default("any"),
    shippingMethod: z.enum(SHIPMENT_METHODS).default("advise"),
    deliveryCity: z.string().trim().min(2).max(80),
    notes: optionalText(1000),
  })
  .transform(({ budgetAmount, budgetCurrency, ...rest }) => ({
    ...rest,
    budget: budgetAmount !== undefined ? { amount: budgetAmount, currency: budgetCurrency } : undefined,
  }));

export type ShipmentRequestInput = z.infer<typeof shipmentRequestSchema>;

export const shipmentStatusField = z.enum(SHIPMENT_STATUSES);
