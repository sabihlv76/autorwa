import { describe, expect, it } from "vitest";
import { allowedPages, canManageAdmins, hasPageAccess, isAdminRole, roleLabel } from "./adminPermissions";

const STAFF = ["super_admin", "admin", "moderator", "finance", "support"];

describe("isAdminRole", () => {
  it("accepts the five staff roles", () => {
    for (const role of STAFF) expect(isAdminRole(role)).toBe(true);
  });

  it("rejects customers, businesses and missing roles", () => {
    expect(isAdminRole("customer")).toBe(false);
    expect(isAdminRole("business")).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
    expect(isAdminRole(null)).toBe(false);
  });
});

describe("allowedPages", () => {
  it("gives no pages to an unknown role (fails closed)", () => {
    expect(allowedPages("customer")).toEqual([]);
    expect(allowedPages(undefined)).toEqual([]);
  });

  it("shows the admin team to Super Admins and Admins only", () => {
    expect(hasPageAccess("super_admin", "admins")).toBe(true);
    expect(hasPageAccess("admin", "admins")).toBe(true);
    for (const role of ["moderator", "finance", "support"]) {
      expect(hasPageAccess(role, "admins")).toBe(false);
    }
  });

  it("limits each role to its own areas", () => {
    expect(hasPageAccess("moderator", "products")).toBe(true);
    expect(hasPageAccess("moderator", "orders")).toBe(false);
    expect(hasPageAccess("finance", "orders")).toBe(true);
    expect(hasPageAccess("finance", "products")).toBe(false);
    expect(hasPageAccess("support", "users")).toBe(true);
    expect(hasPageAccess("support", "audit")).toBe(false);
  });

  it("opens import requests to the roles that handle customers", () => {
    for (const role of ["super_admin", "admin", "finance", "support"]) {
      expect(hasPageAccess(role, "shipments")).toBe(true);
    }
    expect(hasPageAccess("moderator", "shipments")).toBe(false);
  });

  it("lets every role open the overview", () => {
    for (const role of STAFF) expect(hasPageAccess(role, "overview")).toBe(true);
  });
});

describe("canManageAdmins", () => {
  it("is for Super Admins only", () => {
    expect(canManageAdmins("super_admin")).toBe(true);
    for (const role of ["admin", "moderator", "finance", "support", "customer", undefined]) {
      expect(canManageAdmins(role)).toBe(false);
    }
  });
});

describe("roleLabel", () => {
  it("names each role", () => {
    expect(roleLabel("super_admin")).toBe("Super Admin");
    expect(roleLabel("finance")).toBe("Finance");
  });
});
