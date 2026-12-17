/**
 * What each admin role can see and do in /ops-console. Pure and
 * dependency-free, so server pages, Server Actions and client components all
 * share it.
 *
 * Roles are fixed here rather than edited per person. A Super Admin manages
 * the admin team; there can be several, but never zero (the actions refuse to
 * deactivate or demote the last active one). An Admin sees every page,
 * including the team list, but can't change it.
 */
import type { Role } from "@/types/user";

export type AdminRole = Extract<Role, "super_admin" | "admin" | "moderator" | "finance" | "support">;

export const ADMIN_ROLES: AdminRole[] = ["super_admin", "admin", "moderator", "finance", "support"];

export type PageKey =
  | "overview"
  | "products"
  | "orders"
  | "call-bookings"
  | "shipments"
  | "advertisements"
  | "users"
  | "audit"
  | "admins";

export interface AdminPermissions {
  pages: PageKey[];
  /** Invite, deactivate and change the role of other admins. */
  canManageAdmins: boolean;
}

const ALL_PAGES: PageKey[] = [
  "overview",
  "products",
  "orders",
  "call-bookings",
  "shipments",
  "advertisements",
  "users",
  "audit",
  "admins",
];

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermissions> = {
  super_admin: { pages: ALL_PAGES, canManageAdmins: true },
  admin: { pages: ALL_PAGES, canManageAdmins: false },
  moderator: { pages: ["overview", "products", "advertisements"], canManageAdmins: false },
  finance: { pages: ["overview", "orders", "call-bookings", "shipments", "audit"], canManageAdmins: false },
  support: { pages: ["overview", "orders", "call-bookings", "shipments", "users"], canManageAdmins: false },
};

/** For an unknown or missing role: no pages, no powers. Fail closed. */
const NO_PERMISSIONS: AdminPermissions = { pages: [], canManageAdmins: false };

export const ROLE_INFO: Record<AdminRole, { label: string; description: string }> = {
  super_admin: {
    label: "Super Admin",
    description: "Everything, plus inviting, deactivating and changing the role of other admins.",
  },
  admin: {
    label: "Admin",
    description: "Every page, including the admin team list, without changing the team.",
  },
  moderator: {
    label: "Moderator",
    description: "Listings and advertisements: adds, edits and removes them.",
  },
  finance: {
    label: "Finance",
    description: "Orders, call bookings, import requests and the audit log.",
  },
  support: {
    label: "Support",
    description: "Orders, call bookings, import requests and customer accounts.",
  },
};

export function isAdminRole(role: string | undefined | null): role is AdminRole {
  return !!role && (ADMIN_ROLES as string[]).includes(role);
}

export function getPermissions(role: string | undefined | null): AdminPermissions {
  return isAdminRole(role) ? ROLE_PERMISSIONS[role] : NO_PERMISSIONS;
}

/** Pages an admin may open. */
export function allowedPages(role: string | undefined | null): PageKey[] {
  return getPermissions(role).pages;
}

export function hasPageAccess(role: string | undefined | null, page: PageKey): boolean {
  return getPermissions(role).pages.includes(page);
}

export function canManageAdmins(role: string | undefined | null): boolean {
  return getPermissions(role).canManageAdmins;
}

export function roleLabel(role: string | undefined | null): string {
  return isAdminRole(role) ? ROLE_INFO[role].label : "Admin";
}
