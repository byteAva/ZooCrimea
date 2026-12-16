export type StaffRole = "owner" | "admin" | "moderator";

export type Permission =
  | "products.read"
  | "products.write"
  | "reviews.read"
  | "reviews.moderate"
  | "reviews.purge_demo"
  | "content.read"
  | "content.write"
  | "constructor.read"
  | "constructor.write"
  | "orders.read"
  | "orders.write"
  | "staff.read"
  | "staff.write"
  | "audit.read"
  | "archive.download";

export const ROLE_LABELS: Record<StaffRole, string> = {
  owner: "Владелец",
  admin: "Администратор",
  moderator: "Модератор",
};

export const ROLE_PERMISSIONS: Record<StaffRole, ReadonlySet<Permission>> = {
  owner: new Set<Permission>([
    "products.read",
    "products.write",
    "reviews.read",
    "reviews.moderate",
    "reviews.purge_demo",
    "content.read",
    "content.write",
    "constructor.read",
    "constructor.write",
    "orders.read",
    "orders.write",
    "staff.read",
    "staff.write",
    "audit.read",
    "archive.download",
  ]),
  admin: new Set<Permission>([
    "products.read",
    "products.write",
    "reviews.read",
    "reviews.moderate",
    "reviews.purge_demo",
    "content.read",
    "content.write",
    "constructor.read",
    "constructor.write",
    "orders.read",
    "orders.write",
    "staff.read",
    "staff.write",
    "audit.read",
    "archive.download",
  ]),
  moderator: new Set<Permission>([
    "products.read",
    "products.write",
    "reviews.read",
    "reviews.moderate",
    "content.read",
    "content.write",
    "constructor.read",
    "constructor.write",
    "orders.read",
    "orders.write",
  ]),
};

export function isStaffRole(value: string): value is StaffRole {
  return value === "owner" || value === "admin" || value === "moderator";
}

export function hasPermission(
  role: string | undefined | null,
  permission: Permission
): boolean {
  if (!role || !isStaffRole(role)) return false;
  return ROLE_PERMISSIONS[role].has(permission);
}

export function listPermissions(role: string): Permission[] {
  if (!isStaffRole(role)) return [];
  return Array.from(ROLE_PERMISSIONS[role]);
}
