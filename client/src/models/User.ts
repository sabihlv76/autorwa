import { Schema, model, models } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String },
    image: { type: String },
    role: {
      type: String,
      enum: ["customer", "business", "super_admin", "admin", "moderator", "finance", "support"],
      required: true,
      default: "customer",
      index: true,
    },
    accountStatus: {
      type: String,
      enum: ["active", "suspended", "closed"],
      required: true,
      default: "active",
    },
    emailVerified: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
    // The admin who invited this staff account, when one did.
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    // Staff invites: SHA-256 of the link's token (the plain token only ever
    // exists in the link itself) and when it stops working. Both are cleared
    // once the invitee sets their password.
    inviteTokenHash: { type: String, select: false, index: true, sparse: true },
    inviteTokenExpires: { type: Date },
  },
  { timestamps: true },
);

export const UserModel = models.User || model("User", userSchema);
