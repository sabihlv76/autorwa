import { connectToDatabase } from "@/lib/db/connect";
import { ADMIN_ROLES, type AdminRole } from "@/lib/auth/adminPermissions";
import { UserModel } from "@/models/User";
import type { AccountStatus } from "@/types/user";

// Staff accounts of /ops-console: users whose role is one of ADMIN_ROLES.
// They live in the same users collection as customers, so they sign in the
// same way. A Super Admin invites them from the Admin team page; until the
// invitee sets a password through the invite link the account can't sign in.

export interface AdminContext {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  accountStatus: AccountStatus;
}

export interface AdminMember extends AdminContext {
  /** False while the invite hasn't been accepted yet. */
  hasPassword: boolean;
  inviteExpiresAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  createdByName: string | null;
}

interface AdminDoc {
  _id: { toString(): string };
  name: string;
  email: string;
  role: AdminRole;
  accountStatus: AccountStatus;
  passwordHash?: string;
  inviteTokenExpires?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  createdBy?: { name?: string } | null;
}

function toContext(doc: AdminDoc): AdminContext {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    accountStatus: doc.accountStatus,
  };
}

/**
 * Makes sure someone can manage the team. Accounts made before roles existed
 * are plain "admin"s: when there is no Super Admin at all, the oldest active
 * admin with a password becomes one.
 */
export async function ensureSuperAdmin(): Promise<void> {
  await connectToDatabase();
  if (await UserModel.exists({ role: "super_admin" })) return;
  const oldest = await UserModel.findOne({
    role: "admin",
    accountStatus: "active",
    passwordHash: { $exists: true },
  })
    .sort({ createdAt: 1 })
    .select("_id")
    .lean<{ _id: unknown } | null>();
  if (oldest) await UserModel.updateOne({ _id: oldest._id }, { $set: { role: "super_admin" } });
}

/** The signed-in staff member, read fresh from the database on every request. */
export async function findAdminContext(id: string): Promise<AdminContext | null> {
  await ensureSuperAdmin();
  const doc = await UserModel.findOne({ _id: id, role: { $in: ADMIN_ROLES } }).lean<AdminDoc | null>();
  return doc ? toContext(doc) : null;
}

/** Every staff account, newest first. */
export async function listAdmins(): Promise<AdminMember[]> {
  await ensureSuperAdmin();
  const docs = await UserModel.find({ role: { $in: ADMIN_ROLES } })
    .select("name email role accountStatus passwordHash inviteTokenExpires lastLoginAt createdAt createdBy")
    .populate("createdBy", "name")
    .sort({ createdAt: -1 })
    .lean<AdminDoc[]>();
  // The hash itself never leaves this function: only whether there is one.
  return docs.map((doc) => ({
    ...toContext(doc),
    hasPassword: Boolean(doc.passwordHash),
    inviteExpiresAt: doc.inviteTokenExpires ? new Date(doc.inviteTokenExpires).toISOString() : null,
    lastLoginAt: doc.lastLoginAt ? new Date(doc.lastLoginAt).toISOString() : null,
    createdAt: new Date(doc.createdAt).toISOString(),
    createdByName: doc.createdBy?.name ?? null,
  }));
}

/** A new staff account with no password yet, waiting on its invite link. */
export async function createInvitedAdmin(input: {
  name: string;
  email: string;
  role: AdminRole;
  inviteTokenHash: string;
  inviteTokenExpires: Date;
  createdBy: string;
}): Promise<AdminContext> {
  await connectToDatabase();
  const doc = await UserModel.create({
    name: input.name,
    email: input.email.toLowerCase(),
    role: input.role,
    accountStatus: "active",
    createdBy: input.createdBy,
    inviteTokenHash: input.inviteTokenHash,
    inviteTokenExpires: input.inviteTokenExpires,
  });
  return toContext(doc.toObject() as unknown as AdminDoc);
}

/** Replaces a pending invite's token, which also voids the previous link. */
export async function renewInvite(id: string, inviteTokenHash: string, inviteTokenExpires: Date) {
  await connectToDatabase();
  await UserModel.updateOne({ _id: id }, { $set: { inviteTokenHash, inviteTokenExpires } });
}

export async function hasPassword(id: string): Promise<boolean> {
  await connectToDatabase();
  return Boolean(await UserModel.exists({ _id: id, passwordHash: { $exists: true } }));
}

export async function updateRole(id: string, role: AdminRole): Promise<void> {
  await connectToDatabase();
  await UserModel.updateOne({ _id: id }, { $set: { role } });
}

/** Active Super Admins other than `excludeId`. */
export async function countOtherActiveSuperAdmins(excludeId: string): Promise<number> {
  await connectToDatabase();
  return UserModel.countDocuments({
    _id: { $ne: excludeId },
    role: "super_admin",
    accountStatus: "active",
  });
}

/**
 * The staff account a not-yet-used invite link belongs to, with whether the
 * link has run out. Null for a link that never existed or was already used.
 */
export async function findInvite(
  inviteTokenHash: string,
): Promise<{ id: string; name: string; email: string; expired: boolean } | null> {
  await connectToDatabase();
  const doc = await UserModel.findOne({
    inviteTokenHash,
    role: { $in: ADMIN_ROLES },
    accountStatus: "active",
    passwordHash: { $exists: false },
  }).lean<AdminDoc | null>();
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    expired: !doc.inviteTokenExpires || new Date(doc.inviteTokenExpires) <= new Date(),
  };
}

/**
 * Sets the invitee's password and spends the invite so the link can't be
 * reused. One conditional update, so two submissions of the same link can't
 * both succeed. Returns false when the link is no longer valid.
 */
export async function acceptInvite(inviteTokenHash: string, passwordHash: string): Promise<boolean> {
  await connectToDatabase();
  const result = await UserModel.updateOne(
    {
      inviteTokenHash,
      inviteTokenExpires: { $gt: new Date() },
      role: { $in: ADMIN_ROLES },
      accountStatus: "active",
      passwordHash: { $exists: false },
    },
    {
      $set: { passwordHash, emailVerified: true },
      $unset: { inviteTokenHash: "", inviteTokenExpires: "" },
    },
  );
  return result.modifiedCount === 1;
}
