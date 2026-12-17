import { z } from "zod";
import { ADMIN_ROLES, type AdminRole } from "@/lib/auth/adminPermissions";

const passwordField = z.string().min(8).max(72);

export const adminRoleField = z.enum(ADMIN_ROLES as [AdminRole, ...AdminRole[]]);

export const inviteAdminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  role: adminRoleField,
});

export const acceptInviteSchema = z
  .object({
    token: z.string().min(1),
    password: passwordField,
    confirmPassword: passwordField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type InviteAdminInput = z.infer<typeof inviteAdminSchema>;
