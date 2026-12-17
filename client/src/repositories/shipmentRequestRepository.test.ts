import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clearCollections, startTestDatabase, stopTestDatabase } from "@/test/mongoTestServer";
import * as shipmentRequestRepository from "./shipmentRequestRepository";

beforeAll(startTestDatabase, 180000);
afterAll(stopTestDatabase, 30000);
afterEach(clearCollections);

function input(overrides: Partial<shipmentRequestRepository.CreateShipmentRequestInput> = {}) {
  return {
    customerName: "Aline",
    phone: "+250788123456",
    category: "vehicle" as const,
    title: "Toyota RAV4",
    specification: "Toyota RAV4 2019 hybrid, automatic, white.",
    quantity: 1,
    origin: "japan" as const,
    shippingMethod: "sea" as const,
    deliveryCity: "Kigali",
    images: ["https://res.cloudinary.com/demo/a.jpg"],
    ...overrides,
  };
}

describe("shipmentRequestRepository", () => {
  it("creates a received request with an SR reference", async () => {
    const { reference } = await shipmentRequestRepository.create(input({ budget: { amount: 20000, currency: "USD" } }));
    expect(reference).toMatch(/^SR-\d{8}-[A-Z0-9]{6}$/);
    const { items } = await shipmentRequestRepository.findMany({ page: 1, pageSize: 10 });
    expect(items[0]).toMatchObject({ reference, status: "received", budget: { amount: 20000, currency: "USD" } });
  });

  it("filters by status and updates it", async () => {
    const { id } = await shipmentRequestRepository.create(input());
    await shipmentRequestRepository.create(input({ title: "Bumper" }));

    const updated = await shipmentRequestRepository.updateStatus(id, "quoted");
    expect(updated?.status).toBe("quoted");
    expect((await shipmentRequestRepository.findMany({ status: "quoted", page: 1, pageSize: 10 })).totalItems).toBe(1);
    expect(await shipmentRequestRepository.countByStatus("received")).toBe(1);
  });

  it("lists only a customer's own requests", async () => {
    const userId = "64b000000000000000000001";
    await shipmentRequestRepository.create(input({ userId, title: "Mine" }));
    await shipmentRequestRepository.create(input({ title: "A guest's" }));
    const mine = await shipmentRequestRepository.findForUser(userId);
    expect(mine.map((r) => r.title)).toEqual(["Mine"]);
  });
});
