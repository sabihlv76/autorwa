import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { AuditLogModel } from "@/models/AuditLog";
// Also registers the User model, which populate("adminUserId") needs.
import { UserModel } from "@/models/User";

export interface AuditLogEntry {
  id: string;
  adminUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface AuditLogDoc {
  _id: { toString(): string };
  adminUserId: { toString(): string };
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

function toEntry(doc: AuditLogDoc): AuditLogEntry {
  return {
    id: doc._id.toString(),
    adminUserId: doc.adminUserId.toString(),
    action: doc.action,
    targetType: doc.targetType,
    targetId: doc.targetId,
    metadata: doc.metadata,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

export async function log({
  adminUserId,
  action,
  targetType,
  targetId,
  metadata,
}: {
  adminUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await connectToDatabase();
  await AuditLogModel.create({ adminUserId, action, targetType, targetId, metadata });
}

export async function listRecent(limit = 50): Promise<AuditLogEntry[]> {
  await connectToDatabase();
  const docs = await AuditLogModel.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean<AuditLogDoc[]>();
  return docs.map(toEntry);
}

export interface AuditLogEntryWithAdmin extends AuditLogEntry {
  adminName: string | null;
  adminEmail: string | null;
}

interface PopulatedAuditLogDoc extends Omit<AuditLogDoc, "adminUserId"> {
  adminUserId: { _id: { toString(): string }; name?: string; email?: string } | null;
}

export interface AuditLogFilters {
  action?: string;
  /** An admin's user id. */
  actorId?: string;
  /** YYYY-MM-DD, Kigali calendar days, both ends included. */
  from?: string;
  to?: string;
  /** Free text: the admin's name or email, or the name/title/email the entry is about. */
  q?: string;
}

export interface AuditLogFacets {
  actions: { action: string; count: number }[];
  actors: { id: string; name: string; email: string; count: number }[];
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function kigaliDayStart(day: string): Date {
  return new Date(`${day}T00:00:00+02:00`);
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function buildQuery(filters: AuditLogFilters): Promise<Record<string, unknown>> {
  const query: Record<string, unknown> = {};
  if (filters.action) query.action = filters.action;
  if (filters.actorId && Types.ObjectId.isValid(filters.actorId)) {
    query.adminUserId = new Types.ObjectId(filters.actorId);
  }

  const createdAt: Record<string, Date> = {};
  if (filters.from && DAY_PATTERN.test(filters.from)) createdAt.$gte = kigaliDayStart(filters.from);
  if (filters.to && DAY_PATTERN.test(filters.to)) {
    createdAt.$lt = new Date(kigaliDayStart(filters.to).getTime() + 24 * 60 * 60 * 1000);
  }
  if (Object.keys(createdAt).length) query.createdAt = createdAt;

  const q = filters.q?.trim();
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    const actors = await UserModel.find({ $or: [{ name: pattern }, { email: pattern }] })
      .select("_id")
      .lean<{ _id: Types.ObjectId }[]>();
    query.$or = [
      { adminUserId: { $in: actors.map((actor) => actor._id) } },
      { "metadata.name": pattern },
      { "metadata.title": pattern },
      { "metadata.email": pattern },
    ];
  }
  return query;
}

function toEntryWithAdmin(doc: PopulatedAuditLogDoc): AuditLogEntryWithAdmin {
  return {
    id: doc._id.toString(),
    // An entry outlives a deleted account; keep the row, just without a name.
    adminUserId: doc.adminUserId?._id.toString() ?? "",
    adminName: doc.adminUserId?.name ?? null,
    adminEmail: doc.adminUserId?.email ?? null,
    action: doc.action,
    targetType: doc.targetType,
    targetId: doc.targetId,
    metadata: doc.metadata,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

/** One page of entries matching the filters, newest first, with who did each. */
export async function search(
  filters: AuditLogFilters,
  { page, pageSize }: { page: number; pageSize: number },
): Promise<{ items: AuditLogEntryWithAdmin[]; total: number; totalPages: number }> {
  await connectToDatabase();
  const query = await buildQuery(filters);
  const [docs, total] = await Promise.all([
    AuditLogModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate("adminUserId", "name email")
      .lean<PopulatedAuditLogDoc[]>(),
    AuditLogModel.countDocuments(query),
  ]);
  return {
    items: docs.map(toEntryWithAdmin),
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Every entry matching the filters, newest first, for the CSV export. */
export async function exportAll(filters: AuditLogFilters, cap = 10000): Promise<AuditLogEntryWithAdmin[]> {
  await connectToDatabase();
  const docs = await AuditLogModel.find(await buildQuery(filters))
    .sort({ createdAt: -1, _id: -1 })
    .limit(cap)
    .populate("adminUserId", "name email")
    .lean<PopulatedAuditLogDoc[]>();
  return docs.map(toEntryWithAdmin);
}

/** The action types and admins that appear in the log, with counts, for the filter menus. */
export async function facets(): Promise<AuditLogFacets> {
  await connectToDatabase();
  const [actions, actors] = await Promise.all([
    AuditLogModel.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$action", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AuditLogModel.aggregate<{ _id: Types.ObjectId; count: number; user: { name: string; email: string }[] }>([
      { $group: { _id: "$adminUserId", count: { $sum: 1 } } },
      { $lookup: { from: UserModel.collection.name, localField: "_id", foreignField: "_id", as: "user" } },
      { $sort: { count: -1 } },
    ]),
  ]);
  return {
    actions: actions.map((a) => ({ action: a._id, count: a.count })),
    actors: actors
      .filter((a) => a.user.length > 0)
      .map((a) => ({ id: a._id.toString(), name: a.user[0].name, email: a.user[0].email, count: a.count })),
  };
}
