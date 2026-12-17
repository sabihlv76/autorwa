export type Role =
  | "customer"
  | "business"
  | "super_admin"
  | "admin"
  | "moderator"
  | "finance"
  | "support";

export type AccountStatus = "active" | "suspended" | "closed";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  accountStatus: AccountStatus;
  image?: string;
  createdAt: string;
}

export interface UserWithPasswordHash extends PublicUser {
  passwordHash?: string;
}
