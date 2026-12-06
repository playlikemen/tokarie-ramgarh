import "server-only";

export const PERMISSIONS = [
  "dashboard.view",
  "products.read",
  "products.write",
  "products.delete",
  "categories.write",
  "inventory.read",
  "inventory.adjust",
  "orders.read",
  "orders.update_status",
  "orders.edit_shipping",
  "orders.refund",
  "orders.export",
  "customers.read",
  "customers.read_pii",
  "customers.manage_status",
  "sellers.write",
  "localities.write",
  "coupons.write",
  "reviews.moderate",
  "content.write",
  "settings.write",
  "staff.manage",
  "roles.manage",
  "audit.read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_DETAILS: Record<Permission, string> = {
  "dashboard.view": "View admin dashboard analytics and summaries",
  "products.read": "View product catalog in admin",
  "products.write": "Create and edit products and variants",
  "products.delete": "Archive or delete products",
  "categories.write": "Create, edit, reorder, and delete categories",
  "inventory.read": "View stock levels and inventory movements",
  "inventory.adjust": "Adjust product stock and low-stock thresholds",
  "orders.read": "View customer orders and tracking timeline",
  "orders.update_status": "Transition order statuses and record notes",
  "orders.edit_shipping": "Edit courier, tracking number, URL, and ETA",
  "orders.refund": "Initiate and process order refunds",
  "orders.export": "Export orders to CSV",
  "customers.read": "View customer directory and order counts",
  "customers.read_pii": "View customer contact details and addresses",
  "customers.manage_status": "Suspend or reactivate customer accounts",
  "sellers.write": "Manage sellers and approve or reject submissions",
  "localities.write": "Manage Ramgarh localities and delivery rules",
  "coupons.write": "Create, edit, and disable discount coupons",
  "reviews.moderate": "Approve or reject customer product reviews",
  "content.write": "Edit banners, pages, collections, and testimonials",
  "settings.write": "Modify store, delivery, and integration settings",
  "staff.manage": "Invite, assign roles, and deactivate staff members",
  "roles.manage": "Create and update staff roles and permissions",
  "audit.read": "View admin audit logs",
};

/** Alias retained for existing RBAC seed/sync callers. */
export const PERMISSION_DESCRIPTIONS: Record<Permission, string> =
  PERMISSION_DETAILS;

export const SYSTEM_ROLE_KEYS = [
  "super_admin",
  "admin",
  "operations_manager",
] as const;

export type SystemRoleKey = (typeof SYSTEM_ROLE_KEYS)[number];

export const DEFAULT_ROLE_PERMISSIONS: Record<
  SystemRoleKey,
  readonly Permission[]
> = {
  super_admin: [...PERMISSIONS],
  admin: [
    "dashboard.view",
    "products.read",
    "products.write",
    "products.delete",
    "categories.write",
    "inventory.read",
    "inventory.adjust",
    "orders.read",
    "orders.update_status",
    "orders.edit_shipping",
    "orders.refund",
    "orders.export",
    "customers.read",
    "customers.read_pii",
    "customers.manage_status",
    "sellers.write",
    "localities.write",
    "coupons.write",
    "reviews.moderate",
    "content.write",
    "audit.read",
  ],
  operations_manager: [
    "dashboard.view",
    "products.read",
    "inventory.read",
    "inventory.adjust",
    "orders.read",
    "orders.update_status",
    "orders.edit_shipping",
    "orders.export",
  ],
};

export interface DefaultRoleDefinition {
  readonly key: SystemRoleKey;
  readonly name: string;
  readonly description: string;
  readonly isSystem: true;
  readonly permissions: readonly Permission[];
}

export const DEFAULT_ROLES: Record<SystemRoleKey, DefaultRoleDefinition> = {
  super_admin: {
    key: "super_admin",
    name: "Super Admin",
    description: "Full marketplace, settings, staff, and role administration.",
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.super_admin,
  },
  admin: {
    key: "admin",
    name: "Admin",
    description:
      "Manage catalog, categories, orders, customers, sellers, coupons, and content.",
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.admin,
  },
  operations_manager: {
    key: "operations_manager",
    name: "Operations Manager",
    description:
      "Fulfil orders, update tracking/shipping, and manage operational inventory.",
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.operations_manager,
  },
};

const PERMISSION_SET = new Set<string>(PERMISSIONS);

export function isPermission(value: string): value is Permission {
  return PERMISSION_SET.has(value);
}
