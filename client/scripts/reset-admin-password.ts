/**
 * One-off script to reset an existing admin's password (e.g. a forgotten
 * password, or rotating the top Super Admin's credential). Unlike
 * create-admin.ts, this updates an account that already exists, and
 * refuses to touch anything that isn't an admin-type role as a safety
 * check against pointing it at the wrong email by mistake.
 *
 * Usage:
 *   ADMIN_EMAIL="jane@example.com" NEW_ADMIN_PASSWORD="..." npx tsx scripts/reset-admin-password.ts
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}
loadEnvLocal();

import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/connect";
import { UserModel } from "../src/models/User";

const PASSWORD_HASH_ROUNDS = 12;
const ADMIN_ROLES = ["super_admin", "admin", "moderator", "finance", "support"];

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const newPassword = process.env.NEW_ADMIN_PASSWORD;

  if (!email || !newPassword) {
    console.error(
      "Set ADMIN_EMAIL (the account to update) and NEW_ADMIN_PASSWORD, then re-run.",
    );
    process.exit(1);
  }
  if (newPassword.length < 8 || newPassword.length > 72) {
    console.error("NEW_ADMIN_PASSWORD must be 8-72 characters (matches the app's own rule).");
    process.exit(1);
  }

  await connectToDatabase();

  const user = await UserModel.findOne({ email: email.toLowerCase() });
  if (!user) {
    console.error(`No user found with email ${email}.`);
    process.exit(1);
  }
  if (!ADMIN_ROLES.includes(user.role)) {
    console.error(
      `${email} is a "${user.role}" account, not an admin one. Refusing to change it with this script.`,
    );
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(newPassword, PASSWORD_HASH_ROUNDS);
  await UserModel.updateOne({ _id: user._id }, { $set: { passwordHash } });

  console.log(`Password updated for ${email} (role: ${user.role}).`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Failed to reset admin password:", err);
  process.exit(1);
});
