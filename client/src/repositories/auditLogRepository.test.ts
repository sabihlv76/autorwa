import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { connectToDatabase } from "@/lib/db/connect";
import { AuditLogModel } from "@/models/AuditLog";
import { UserModel } from "@/models/User";
import { clearCollections, startTestDatabase, stopTestDatabase } from "@/test/mongoTestServer";
import * as auditLogRepository from "./auditLogRepository";

beforeAll(async () => {
  await startTestDatabase();
  await connectToDatabase();
}, 180000);
afterAll(stopTestDatabase, 30000);
afterEach(clearCollections);

async function seed() {
  const alice = await UserModel.create({ name: "Alice Admin", email: "alice@example.com", role: "super_admin" });
  const bob = await UserModel.create({ name: "Bob Moderator", email: "bob@example.com", role: "moderator" });
  await AuditLogModel.create([
    {
      adminUserId: alice._id,
      action: "admin.invited",
      targetType: "user",
      targetId: "u1",
      metadata: { name: "Grace" },
      createdAt: new Date("2026-12-01T10:00:00+02:00"),
    },
    {
      adminUserId: bob._id,
      action: "product.create",
      targetType: "product",
      targetId: "p1",
      metadata: { title: "Toyota RAV4" },
      createdAt: new Date("2026-12-02T23:30:00+02:00"),
    },
    {
      adminUserId: bob._id,
      action: "product.update",
      targetType: "product",
      targetId: "p1",
      metadata: { title: "Toyota RAV4 (2019)" },
      createdAt: new Date("2026-12-03T08:00:00+02:00"),
    },
  ]);
  return { alice: alice._id.toString(), bob: bob._id.toString() };
}

const page = { page: 1, pageSize: 50 };

describe("auditLogRepository.search", () => {
  it("lists newest first with the admin's name", async () => {
    await seed();
    const { items, total } = await auditLogRepository.search({}, page);
    expect(total).toBe(3);
    expect(items.map((e) => e.action)).toEqual(["product.update", "product.create", "admin.invited"]);
    expect(items[0]).toMatchObject({ adminName: "Bob Moderator", adminEmail: "bob@example.com" });
  });

  it("filters by action and by admin", async () => {
    const { alice } = await seed();
    expect((await auditLogRepository.search({ action: "product.create" }, page)).total).toBe(1);
    const byAlice = await auditLogRepository.search({ actorId: alice }, page);
    expect(byAlice.items.map((e) => e.action)).toEqual(["admin.invited"]);
  });

  it("filters by Kigali calendar days, both ends included", async () => {
    await seed();
    // 23:30 Kigali on the 2nd is still the 2nd, though it's 21:30 UTC.
    const result = await auditLogRepository.search({ from: "2026-12-02", to: "2026-12-02" }, page);
    expect(result.items.map((e) => e.action)).toEqual(["product.create"]);
  });

  it("searches admin names and what the entry is about", async () => {
    await seed();
    expect((await auditLogRepository.search({ q: "alice" }, page)).total).toBe(1);
    expect((await auditLogRepository.search({ q: "rav4" }, page)).total).toBe(2);
    expect((await auditLogRepository.search({ q: "grace" }, page)).total).toBe(1);
    // Regex characters are taken literally.
    expect((await auditLogRepository.search({ q: "(2019)" }, page)).total).toBe(1);
  });

  it("pages through results", async () => {
    await seed();
    const second = await auditLogRepository.search({}, { page: 2, pageSize: 2 });
    expect(second.totalPages).toBe(2);
    expect(second.items.map((e) => e.action)).toEqual(["admin.invited"]);
  });
});

describe("auditLogRepository.facets", () => {
  it("counts actions and admins", async () => {
    const { bob } = await seed();
    const facets = await auditLogRepository.facets();
    expect(facets.actions).toHaveLength(3);
    expect(facets.actors[0]).toMatchObject({ id: bob, name: "Bob Moderator", count: 2 });
  });
});
