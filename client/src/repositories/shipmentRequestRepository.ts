import { connectToDatabase } from "@/lib/db/connect";
import { createWithUniqueReference } from "@/lib/referenceGenerator";
import { ShipmentRequestModel } from "@/models/ShipmentRequest";
import type { PaginatedResult } from "@/features/products/lib/paginate";
import type {
  ShipmentCategory,
  ShipmentMethod,
  ShipmentOrigin,
  ShipmentStatus,
} from "@/features/shipping/lib/options";

export interface ShipmentRequest {
  id: string;
  reference: string;
  customerName: string;
  phone: string;
  email?: string;
  category: ShipmentCategory;
  title: string;
  specification: string;
  quantity: number;
  budget?: { amount: number; currency: "RWF" | "USD" };
  origin: ShipmentOrigin;
  shippingMethod: ShipmentMethod;
  deliveryCity: string;
  notes?: string;
  images: string[];
  status: ShipmentStatus;
  createdAt: string;
}

interface ShipmentRequestDoc extends Omit<ShipmentRequest, "id" | "createdAt"> {
  _id: { toString(): string };
  createdAt: Date;
}

function toShipmentRequest(doc: ShipmentRequestDoc): ShipmentRequest {
  return {
    id: doc._id.toString(),
    reference: doc.reference,
    customerName: doc.customerName,
    phone: doc.phone,
    email: doc.email,
    category: doc.category,
    title: doc.title,
    specification: doc.specification,
    quantity: doc.quantity,
    budget: doc.budget ? { amount: doc.budget.amount, currency: doc.budget.currency } : undefined,
    origin: doc.origin,
    shippingMethod: doc.shippingMethod,
    deliveryCity: doc.deliveryCity,
    notes: doc.notes,
    images: [...(doc.images ?? [])],
    status: doc.status,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

export type CreateShipmentRequestInput = Omit<ShipmentRequest, "id" | "reference" | "status" | "createdAt"> & {
  userId?: string;
};

export async function create(input: CreateShipmentRequestInput): Promise<{ id: string; reference: string }> {
  await connectToDatabase();
  return createWithUniqueReference(
    async (reference) => {
      const doc = await ShipmentRequestModel.create({ ...input, reference, status: "received" });
      return { id: doc._id.toString(), reference };
    },
    { prefix: "SR" },
  );
}

export async function findMany({
  status,
  page,
  pageSize,
}: {
  status?: ShipmentStatus;
  page: number;
  pageSize: number;
}): Promise<PaginatedResult<ShipmentRequest>> {
  await connectToDatabase();
  const query = status ? { status } : {};
  const totalItems = await ShipmentRequestModel.countDocuments(query);
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const docs = await ShipmentRequestModel.find(query)
    .sort({ createdAt: -1 })
    .skip((safePage - 1) * pageSize)
    .limit(pageSize)
    .lean<ShipmentRequestDoc[]>();

  return { items: docs.map(toShipmentRequest), page: safePage, pageSize, totalItems, totalPages };
}

/** A signed-in customer's own requests, newest first. */
export async function findForUser(userId: string, limit = 20): Promise<ShipmentRequest[]> {
  await connectToDatabase();
  const docs = await ShipmentRequestModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean<ShipmentRequestDoc[]>();
  return docs.map(toShipmentRequest);
}

export async function updateStatus(id: string, status: ShipmentStatus): Promise<ShipmentRequest | null> {
  await connectToDatabase();
  const doc = await ShipmentRequestModel.findOneAndUpdate(
    { _id: id },
    { $set: { status } },
    { returnDocument: "after" },
  ).lean<ShipmentRequestDoc | null>();
  return doc ? toShipmentRequest(doc) : null;
}

export async function countByStatus(status: ShipmentStatus): Promise<number> {
  await connectToDatabase();
  return ShipmentRequestModel.countDocuments({ status });
}
