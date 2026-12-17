import { describe, expect, it } from "vitest";
import { shipmentRequestSchema } from "./shipment";

const valid = {
  name: "Aline Uwimana",
  phone: "+250 788 123 456",
  email: "",
  category: "vehicle",
  title: "Toyota RAV4 2019 hybrid",
  specification: "Toyota RAV4 2019, hybrid, automatic, white or silver, under 80,000 km.",
  quantity: "1",
  budgetAmount: "",
  budgetCurrency: "RWF",
  origin: "japan",
  shippingMethod: "sea",
  deliveryCity: "Kigali",
  notes: "",
};

describe("shipmentRequestSchema", () => {
  it("accepts a complete request and drops empty optionals", () => {
    const parsed = shipmentRequestSchema.parse(valid);
    expect(parsed).toMatchObject({ name: "Aline Uwimana", quantity: 1, origin: "japan" });
    expect(parsed.email).toBeUndefined();
    expect(parsed.budget).toBeUndefined();
    expect(parsed.notes).toBeUndefined();
  });

  it("reads a budget with spaces or commas", () => {
    const parsed = shipmentRequestSchema.parse({ ...valid, budgetAmount: "25,000 000", budgetCurrency: "USD" });
    expect(parsed.budget).toEqual({ amount: 25000000, currency: "USD" });
  });

  it("requires a specification of at least 30 characters", () => {
    const result = shipmentRequestSchema.safeParse({ ...valid, specification: "A RAV4 please" });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.specification).toBeDefined();
  });

  it("rejects an unknown category, origin or shipping method", () => {
    expect(shipmentRequestSchema.safeParse({ ...valid, category: "boat" }).success).toBe(false);
    expect(shipmentRequestSchema.safeParse({ ...valid, origin: "mars" }).success).toBe(false);
    expect(shipmentRequestSchema.safeParse({ ...valid, shippingMethod: "rail" }).success).toBe(false);
  });

  it("rejects a bad phone, quantity, email or budget", () => {
    expect(shipmentRequestSchema.safeParse({ ...valid, phone: "abc" }).success).toBe(false);
    expect(shipmentRequestSchema.safeParse({ ...valid, quantity: "0" }).success).toBe(false);
    expect(shipmentRequestSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(shipmentRequestSchema.safeParse({ ...valid, budgetAmount: "-5" }).success).toBe(false);
  });

  it("defaults origin, method and quantity when they are missing", () => {
    const { origin, shippingMethod, quantity, ...rest } = valid;
    void origin;
    void shippingMethod;
    void quantity;
    const parsed = shipmentRequestSchema.parse(rest);
    expect(parsed).toMatchObject({ origin: "any", shippingMethod: "advise", quantity: 1 });
  });
});
