import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { connectToDatabase } from "@/lib/db/connect";
import { UserModel } from "@/models/User";
import { clearCollections, startTestDatabase, stopTestDatabase } from "@/test/mongoTestServer";
import * as adminRepository from "./adminRepository";

// These tests write through UserModel directly, so connect up front
// instead of relying on a repository call to do it.
beforeAll(async () => {
  await startTestDatabase();
  await connectToDatabase();
}, 180000);
afterAll(stopTestDatabase, 30000);
afterEach(clearCollections);

async function makeUser(overrides: Record<string, unknown> = {}) {
  const doc = await UserModel.create({
    name: "Staff Member",
    email: `staff${Math.random().toString(36).slice(2)}@example.com`,
    passwordHash: "x",
    role: "admin",
    accountStatus: "active",
    ...overrides,
  });
  return doc._id.toString();
}

function invite(overrides: Partial<Parameters<typeof adminRepository.createInvitedAdmin>[0]> = {}) {
  return {
    name: "New Person",
    email: "New@Example.com",
    role: "finance" as const,
    inviteTokenHash: "hash-1",
    inviteTokenExpires: new Date(Date.now() + 60_000),
    createdBy: "000000000000000000000000",
    ...overrides,
  };
}

describe("ensureSuperAdmin", () => {
  it("makes the oldest active admin a Super Admin when there is none", async () => {
    const first = await makeUser({ createdAt: new Date("2026-01-01") });
    const second = await makeUser({ createdAt: new Date("2026-02-01") });

    await adminRepository.ensureSuperAdmin();

    expect((await adminRepository.findAdminContext(first))?.role).toBe("super_admin");
    expect((await adminRepository.findAdminContext(second))?.role).toBe("admin");
  });

  it("leaves the team alone when a Super Admin exists", async () => {
    const plain = await makeUser({ createdAt: new Date("2026-01-01") });
    await makeUser({ role: "super_admin", createdAt: new Date("2026-02-01") });

    await adminRepository.ensureSuperAdmin();

    expect((await adminRepository.findAdminContext(plain))?.role).toBe("admin");
  });
});

describe("findAdminContext", () => {
  it("returns null for a customer account", async () => {
    await makeUser({ role: "super_admin" });
    const customer = await makeUser({ role: "customer" });
    expect(await adminRepository.findAdminContext(customer)).toBeNull();
  });
});

describe("invites", () => {
  it("creates a staff account with no password, listed as not set up", async () => {
    const inviter = await makeUser({ name: "Inviter", role: "super_admin" });
    await adminRepository.createInvitedAdmin(invite({ createdBy: inviter }));

    const members = await adminRepository.listAdmins();
    const added = members.find((m) => m.role === "finance");
    expect(added).toMatchObject({
      email: "new@example.com",
      accountStatus: "active",
      hasPassword: false,
      createdByName: "Inviter",
    });
    expect(added?.inviteExpiresAt).not.toBeNull();
    expect(members.find((m) => m.name === "Inviter")?.hasPassword).toBe(true);
  });

  it("finds a pending invite by its hash and reports expiry", async () => {
    await adminRepository.createInvitedAdmin(invite());
    await adminRepository.createInvitedAdmin(
      invite({ email: "old@example.com", inviteTokenHash: "hash-old", inviteTokenExpires: new Date(Date.now() - 1000) }),
    );

    expect(await adminRepository.findInvite("hash-1")).toMatchObject({ email: "new@example.com", expired: false });
    expect(await adminRepository.findInvite("hash-old")).toMatchObject({ expired: true });
    expect(await adminRepository.findInvite("nope")).toBeNull();
  });

  it("accepts an invite exactly once", async () => {
    const created = await adminRepository.createInvitedAdmin(invite());

    expect(await adminRepository.acceptInvite("hash-1", "password-hash")).toBe(true);
    expect(await adminRepository.acceptInvite("hash-1", "other-hash")).toBe(false);
    expect(await adminRepository.hasPassword(created.id)).toBe(true);
    expect(await adminRepository.findInvite("hash-1")).toBeNull();
  });

  it("refuses an expired invite", async () => {
    await adminRepository.createInvitedAdmin(invite({ inviteTokenExpires: new Date(Date.now() - 1000) }));
    expect(await adminRepository.acceptInvite("hash-1", "password-hash")).toBe(false);
  });

  it("renewing an invite voids the old link", async () => {
    const created = await adminRepository.createInvitedAdmin(invite());
    await adminRepository.renewInvite(created.id, "hash-2", new Date(Date.now() + 60_000));

    expect(await adminRepository.findInvite("hash-1")).toBeNull();
    expect(await adminRepository.findInvite("hash-2")).toMatchObject({ id: created.id });
  });
});

describe("countOtherActiveSuperAdmins", () => {
  it("counts only other, active Super Admins", async () => {
    const me = await makeUser({ role: "super_admin" });
    await makeUser({ role: "super_admin", accountStatus: "suspended" });
    await makeUser({ role: "admin" });
    expect(await adminRepository.countOtherActiveSuperAdmins(me)).toBe(0);

    await makeUser({ role: "super_admin" });
    expect(await adminRepository.countOtherActiveSuperAdmins(me)).toBe(1);
  });
});
