import { Schema, model, models } from "mongoose";
import {
  SHIPMENT_CATEGORIES,
  SHIPMENT_METHODS,
  SHIPMENT_ORIGINS,
  SHIPMENT_STATUSES,
} from "@/features/shipping/lib/options";

// A customer asking Autorwa to source an item abroad and ship it to Rwanda.
// Guests can send one, so userId is only set when they were signed in.
const shipmentRequestSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    customerName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    category: { type: String, enum: SHIPMENT_CATEGORIES, required: true },
    title: { type: String, required: true },
    specification: { type: String, required: true },
    quantity: { type: Number, required: true, default: 1 },
    budget: {
      type: new Schema(
        { amount: { type: Number, required: true }, currency: { type: String, enum: ["RWF", "USD"], required: true } },
        { _id: false },
      ),
    },
    origin: { type: String, enum: SHIPMENT_ORIGINS, required: true, default: "any" },
    shippingMethod: { type: String, enum: SHIPMENT_METHODS, required: true, default: "advise" },
    deliveryCity: { type: String, required: true },
    notes: { type: String },
    images: { type: [String], default: [] },
    status: { type: String, enum: SHIPMENT_STATUSES, required: true, default: "received", index: true },
  },
  { timestamps: true },
);

export const ShipmentRequestModel =
  models.ShipmentRequest || model("ShipmentRequest", shipmentRequestSchema);
