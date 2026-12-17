import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { connectToDatabase } from "@/lib/db/connect";
import { AuditLogModel } from "@/models/AuditLog";
import { UserModel } from "@/models/User";
import { clearCollections, startTestDatabase, stopTestDatabase } from "@/test/mongoTestServer";

// The signed-in admin is whoever `actingAs` points at, read fresh like the
// real requireAdmin does, so role checks run against the database.
let actingAs: string | null = null;
vi.mock("@/lib/auth/requireAdmin", async () => {
  const { findAdminContext } = await import("@/repositories/adminRepository");
  const { hasPageAccess } = await import("@/lib/auth/adminPermissions");
  return {
    requireAdminAction: async (...pages: string[]) => {
      if (!actingAs) return null;
      const admin = await findAdminContext(actingAs);
      if (!admin || admin.accountStatus !== "active") return null;
      if (pages.length && !pages.some((p) => hasPageAccess(admin.role, p as never))) return null;
      return { user: { id: admin.id }, admin };
    },
  };
});
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "autorwa.test", "x-forwarded-proto": "https" }),
}));
const gateCookie = vi.fn();
vi.mock("@/lib/auth/adminGate", () => ({ setAdminGateCookie: () => gateCookie() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { inviteAdminAction } = await import("./inviteAdmin");
const { changeAdminRoleAction, resendAdminInviteAction, setAdminActiveAction } = await import("./manageAdmin");
const { acceptAdminInviteAction } = await import("./acceptAdminInvite");

beforeAll(async () => {
  await startTestDatabase();
  await connectToDatabase();
}, 180000);
afterAll(stopTestDatabase, 30000);
afterEach(clearCollections);
beforeEach(() => {
  actingAs = null;
  gateCookie.mockClear();
});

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

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const roleOf = async (id: string) => (await UserModel.findById(id).lean<{ role: string }>())?.role;
const statusOf = async (id: string) =>
  (await UserModel.findById(id).lean<{ accountStatus: string }>())?.accountStatus;

describe("inviteAdminAction", () => {
  it("lets a Super Admin invite and returns a one-time link", async () => {
    actingAs = await makeUser({ role: "super_admin" });
    const result = await inviteAdminAction(
      { success: false },
      form({ name: "Grace", email: "grace@example.com", role: "support" }),
    );

    expect(result.success).toBe(true);
    expect(result.inviteUrl).toMatch(/^https:\/\/autorwa\.test\/admin-invite\/[0-9a-f]{64}$/);
    const invited = await UserModel.findOne({ email: "grace@example.com" }).lean<{ passwordHash?: string; role: string }>();
    expect(invited?.role).toBe("support");
    expect(invited?.passwordHash).toBeUndefined();
    expect(await AuditLogModel.countDocuments({ action: "admin.invited" })).toBe(1);
  });

  it("refuses a plain Admin", async () => {
    await makeUser({ role: "super_admin" });
    actingAs = await makeUser({ role: "admin" });
    const result = await inviteAdminAction(
      { success: false },
      form({ name: "Grace", email: "grace@example.com", role: "support" }),
    );
    expect(result).toMatchObject({ success: false, error: "Only a Super Admin can add new admins." });
  });

  it("refuses an email that already has an account", async () => {
    actingAs = await makeUser({ role: "super_admin" });
    await makeUser({ role: "customer", email: "taken@example.com" });
    const result = await inviteAdminAction(
      { success: false },
      form({ name: "Grace", email: "taken@example.com", role: "support" }),
    );
    expect(result.fieldErrors?.email).toBeDefined();
  });
});

describe("changeAdminRoleAction / setAdminActiveAction", () => {
  it("changes another admin's role and logs it", async () => {
    actingAs = await makeUser({ role: "super_admin" });
    const target = await makeUser({ role: "moderator" });

    expect(await changeAdminRoleAction(target, "finance")).toEqual({ success: true });
    expect(await roleOf(target)).toBe("finance");
    expect(await AuditLogModel.countDocuments({ action: "admin.role_changed" })).toBe(1);
  });

  it("won't let you change your own access", async () => {
    const me = await makeUser({ role: "super_admin" });
    await makeUser({ role: "super_admin" });
    actingAs = me;
    expect((await changeAdminRoleAction(me, "admin")).success).toBe(false);
    expect((await setAdminActiveAction(me, false)).success).toBe(false);
  });

  it("always leaves at least one active Super Admin", async () => {
    // The caller must be an active Super Admin and can't target themselves,
    // so removing every other Super Admin still leaves the caller.
    const me = await makeUser({ role: "super_admin" });
    const other = await makeUser({ role: "super_admin" });
    actingAs = me;
    expect((await changeAdminRoleAction(other, "admin")).success).toBe(true);
    expect((await changeAdminRoleAction(me, "admin")).success).toBe(false);
    expect((await setAdminActiveAction(me, false)).success).toBe(false);
    expect(await UserModel.countDocuments({ role: "super_admin", accountStatus: "active" })).toBe(1);

    // And someone who is no longer a Super Admin can't touch the team.
    actingAs = other;
    expect((await setAdminActiveAction(me, false)).success).toBe(false);
    expect(await statusOf(me)).toBe("active");
  });

  it("deactivates and reactivates another admin", async () => {
    actingAs = await makeUser({ role: "super_admin" });
    const target = await makeUser({ role: "support" });

    expect((await setAdminActiveAction(target, false)).success).toBe(true);
    expect(await statusOf(target)).toBe("suspended");
    expect((await setAdminActiveAction(target, true)).success).toBe(true);
    expect(await statusOf(target)).toBe("active");
  });
});

describe("resend and accept", () => {
  async function invited() {
    actingAs = await makeUser({ role: "super_admin" });
    const result = await inviteAdminAction(
      { success: false },
      form({ name: "Grace Hopper", email: "grace@example.com", role: "finance" }),
    );
    const token = result.inviteUrl!.split("/").pop()!;
    const id = (await UserModel.findOne({ email: "grace@example.com" }).lean<{ _id: unknown }>())!._id!.toString();
    return { token, id };
  }

  it("sets the password, opens the admin gate and sends them to sign in", async () => {
    const { token, id } = await invited();
    await expect(
      acceptAdminInviteAction({ success: false }, form({ token, password: "s3cret-pass", confirmPassword: "s3cret-pass" })),
    ).rejects.toThrow("REDIRECT:/admin-signin?invited=1");
    expect(gateCookie).toHaveBeenCalledOnce();
    const user = await UserModel.findById(id).lean<{ passwordHash?: string }>();
    expect(user?.passwordHash).toBeTruthy();

    // The same link doesn't work twice.
    const again = await acceptAdminInviteAction(
      { success: false },
      form({ token, password: "another-pass", confirmPassword: "another-pass" }),
    );
    expect(again.success).toBe(false);
  });

  it("resending voids the old link", async () => {
    const { token, id } = await invited();
    const resent = await resendAdminInviteAction(id);
    expect(resent.success).toBe(true);
    expect(resent.inviteUrl).not.toContain(token);

    const withOld = await acceptAdminInviteAction(
      { success: false },
      form({ token, password: "s3cret-pass", confirmPassword: "s3cret-pass" }),
    );
    expect(withOld.success).toBe(false);
  });

  it("won't resend for an account that's already set up", async () => {
    actingAs = await makeUser({ role: "super_admin" });
    const target = await makeUser({ role: "finance" });
    expect((await resendAdminInviteAction(target)).success).toBe(false);
  });
});
