import type { ReactNode } from "react";
import type { PageKey } from "@/lib/auth/adminPermissions";

export interface NavLink {
  href: string;
  label: string;
  /** Set when this link is its own page with its own permission. */
  page?: PageKey;
}

export interface NavGroup {
  key: string;
  /** The permission that decides who sees this group (adminPermissions.ts). */
  page: PageKey;
  label: string;
  href: string;
  icon: ReactNode;
  links?: NavLink[];
}

function iconWrap(path: ReactNode) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4.5 w-4.5">
      {path}
    </svg>
  );
}

export const ICONS = {
  overview: iconWrap(
    <path
      d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />,
  ),
  products: iconWrap(
    <path
      d="M3 12l2-7h14l2 7M5 12v7h14v-7M5 12h14M9 16h2m2 0h2"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  orders: iconWrap(
    <path
      d="M6 7h12l1 13H5L6 7Zm3 0V5a3 3 0 0 1 6 0v2"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  calls: iconWrap(
    <path
      d="M6 3h4l1.5 4L9 8.5a12 12 0 0 0 6.5 6.5L17 13l4 1.5v4a1.5 1.5 0 0 1-1.6 1.5A17 17 0 0 1 4.5 4.6 1.5 1.5 0 0 1 6 3Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  shipments: iconWrap(
    <path
      d="M3 7l9-4 9 4v10l-9 4-9-4V7Zm0 0l9 4 9-4M12 11v10"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  ads: iconWrap(
    <path
      d="M3 10v4h3l5 4V6L6 10H3Zm14.5-2.5a5 5 0 0 1 0 9M15 9a2.5 2.5 0 0 1 0 6"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  users: iconWrap(
    <path
      d="M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 8c0-3 2.5-5 6-5s6 2 6 5M14 15c3 0 6 1.5 6 5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  audit: iconWrap(
    <path
      d="M8 4h8l3 3v13H5V4h3Zm1 7h6m-6 4h6m-6-8h3"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  admins: iconWrap(
    <path
      d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Zm-3 9l2 2 4-4"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  more: iconWrap(
    <path
      d="M5 12h.01M12 12h.01M19 12h.01"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
};

const ORDER_STATUSES = ["created", "whatsapp_opened", "customer_confirmed", "processing", "completed", "cancelled"];
const BOOKING_STATUSES = ["requested", "confirmed", "completed", "cancelled", "no_show"];
const SHIPMENT_STATUSES = ["received", "reviewing", "quoted", "confirmed", "shipping", "delivered", "cancelled"];

function humanize(value: string) {
  return value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export const NAV_GROUPS: NavGroup[] = [
  { key: "overview", page: "overview", label: "Overview", href: "/ops-console", icon: ICONS.overview },
  {
    key: "products",
    page: "products",
    label: "Products",
    href: "/ops-console/products",
    icon: ICONS.products,
    links: [
      { href: "/ops-console/products", label: "All products" },
      { href: "/ops-console/products?new=1", label: "Add product" },
    ],
  },
  {
    key: "orders",
    page: "orders",
    label: "Orders",
    href: "/ops-console/orders",
    icon: ICONS.orders,
    links: [
      { href: "/ops-console/orders", label: "All orders" },
      ...ORDER_STATUSES.map((s) => ({
        href: `/ops-console/orders?status=${s}`,
        label: humanize(s),
      })),
    ],
  },
  {
    key: "calls",
    page: "call-bookings",
    label: "Call bookings",
    href: "/ops-console/call-bookings",
    icon: ICONS.calls,
    links: [
      { href: "/ops-console/call-bookings", label: "All bookings" },
      ...BOOKING_STATUSES.map((s) => ({
        href: `/ops-console/call-bookings?status=${s}`,
        label: humanize(s),
      })),
    ],
  },
  {
    key: "shipments",
    page: "shipments",
    label: "Imports",
    href: "/ops-console/shipments",
    icon: ICONS.shipments,
    links: [
      { href: "/ops-console/shipments", label: "All import requests" },
      ...SHIPMENT_STATUSES.map((s) => ({
        href: `/ops-console/shipments?status=${s}`,
        label: humanize(s),
      })),
    ],
  },
  {
    key: "ads",
    page: "advertisements",
    label: "Ads",
    href: "/ops-console/advertisements",
    icon: ICONS.ads,
    links: [
      { href: "/ops-console/advertisements", label: "All advertisements" },
      { href: "/ops-console/advertisements?new=1", label: "Add advertisement" },
    ],
  },
  {
    key: "users",
    page: "users",
    label: "Users",
    href: "/ops-console/users",
    icon: ICONS.users,
    links: [
      { href: "/ops-console/users", label: "All users" },
      { href: "/ops-console/users?role=customer", label: "Customers" },
    ],
  },
  {
    key: "team",
    page: "admins",
    label: "Team",
    href: "/ops-console/admins",
    icon: ICONS.admins,
    links: [
      { href: "/ops-console/admins", label: "Admin team", page: "admins" },
      { href: "/ops-console/audit", label: "Audit log", page: "audit" },
    ],
  },
];

/**
 * The groups this admin may open. A group whose links are separate pages
 * keeps only the links the role allows; left with one, it becomes that plain
 * link. Hiding a link is only convenience: every page and action re-checks
 * the same permission on the server.
 */
export function navGroupsFor(pages: PageKey[]): NavGroup[] {
  const result: NavGroup[] = [];
  for (const group of NAV_GROUPS) {
    const perPage = group.links?.some((link) => link.page);
    if (!perPage) {
      if (pages.includes(group.page)) result.push(group);
      continue;
    }
    const links = (group.links ?? []).filter((link) => link.page && pages.includes(link.page));
    if (links.length === 0) continue;
    if (links.length === 1) {
      result.push({ ...group, page: links[0].page!, label: links[0].label, href: links[0].href, links: undefined });
    } else {
      result.push({ ...group, href: links[0].href, links });
    }
  }
  return result;
}

/** Whether the current page belongs to this group. The overview's href is a
 * prefix of every page, so it only matches exactly. */
export function isGroupActive(group: NavGroup, pathname: string): boolean {
  const matches = (href: string) => {
    const path = href.split("?")[0];
    return path === "/ops-console" ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
  };
  return matches(group.href) || (group.links ?? []).some((link) => matches(link.href));
}

/** The handful of groups an admin reaches for most often, pinned to the
 * mobile bottom nav; everything else (Imports/Ads/Users/Team) lives
 * behind that bar's "More" sheet. */
export const BOTTOM_NAV_CORE_KEYS = ["overview", "products", "orders", "calls"];
