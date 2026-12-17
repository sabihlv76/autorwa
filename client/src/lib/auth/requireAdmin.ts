import { notFound, redirect } from "next/navigation";
import type { Session } from "next-auth";
import { hasPageAccess, isAdminRole, type PageKey } from "@/lib/auth/adminPermissions";
import { type AdminContext, findAdminContext } from "@/repositories/adminRepository";
import { auth } from "./auth";
import { hasAdminGateCookie } from "./adminGate";

/** A signed-in staff member: the session plus their account as it is right now. */
export type AdminSession = Session & { admin: AdminContext };

/**
 * The staff member behind this request, or null. The account is re-read from
 * the database every time (not trusted from the session cookie), so a
 * deactivated admin or a changed role takes effect on their very next
 * request rather than when their session expires.
 */
async function currentAdmin(): Promise<AdminSession | null> {
  const session = await auth();
  const gated = await hasAdminGateCookie();
  if (!session?.user?.id || !gated || !isAdminRole(session.user.role)) return null;
  const admin = await findAdminContext(session.user.id);
  if (!admin || admin.accountStatus !== "active") return null;
  return { ...session, admin };
}

/**
 * For Server Components/pages. A non-admin (or signed-out visitor), or an
 * admin session missing the secret-URL gate cookie, gets a plain 404 — not
 * a redirect to sign-in, which would reveal that a protected admin area
 * exists at this URL. An admin whose role doesn't include `page` is sent back
 * to the overview.
 */
export async function requireAdminPage(page?: PageKey): Promise<AdminSession> {
  const session = await currentAdmin();
  if (!session) notFound();
  if (page && !hasPageAccess(session.admin.role, page)) {
    redirect("/ops-console?denied=1");
  }
  return session;
}

/**
 * For Server Actions and admin Route Handlers. A Server Action is its own
 * callable endpoint — the page-level guard above does NOT protect it, so
 * every admin action must independently re-check, including the area it
 * belongs to. Returns null instead of throwing so callers can shape their
 * own error response.
 */
export async function requireAdminAction(...pages: PageKey[]): Promise<AdminSession | null> {
  const session = await currentAdmin();
  if (!session) return null;
  const { role } = session.admin;
  if (pages.length && !pages.some((page) => hasPageAccess(role, page))) return null;
  return session;
}

/**
 * For the admin sign-in page only: checks just the gate cookie, not a full
 * admin session — establishing that session is the whole point of the page
 * this guards.
 */
export async function requireAdminGate(): Promise<void> {
  const gated = await hasAdminGateCookie();
  if (!gated) {
    notFound();
  }
}
