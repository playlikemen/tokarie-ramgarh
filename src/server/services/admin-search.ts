import "server-only";
import { and, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { user } from "@/server/db/schema/auth";
import { productVariants, products } from "@/server/db/schema/catalog";
import { orders } from "@/server/db/schema/orders";
import { staffMembers } from "@/server/db/schema/rbac";
import { can } from "@/server/rbac/can";

export function maskEmail(email: string): string {
  const atIdx = email.indexOf("@");
  if (atIdx <= 0) return "***";
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export function maskPhone(phone: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export interface AdminSearchOrderResult {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalPaise: number;
  placedAt: Date;
  customerLabel: string;
}

export interface AdminSearchProductResult {
  id: string;
  name: string;
  slug: string;
  status: string;
  minPricePaise: number;
  matchedSku: string | null;
}

export interface AdminSearchCustomerResult {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  piiMasked: boolean;
}

export interface AdminGlobalSearchResult {
  query: string;
  orders: AdminSearchOrderResult[];
  products: AdminSearchProductResult[];
  customers: AdminSearchCustomerResult[];
}

export async function globalAdminSearch(
  ctx: StaffContext,
  rawQuery: string,
): Promise<AdminGlobalSearchResult> {
  const q = rawQuery.trim();
  if (q.length < 2) {
    return { query: q, orders: [], products: [], customers: [] };
  }

  const pattern = `%${q}%`;
  const canOrders = can(ctx, "orders.read");
  const canProducts = can(ctx, "products.read");
  const canCustomers = can(ctx, "customers.read");
  const canCustomerPii = can(ctx, "customers.read_pii");

  const [orderRows, productRows, customerRows] = await Promise.all([
    canOrders
      ? db
          .select({
            id: orders.id,
            orderNumber: orders.orderNumber,
            status: orders.status,
            paymentStatus: orders.paymentStatus,
            totalPaise: orders.totalPaise,
            placedAt: orders.placedAt,
            contactName: orders.contactName,
          })
          .from(orders)
          .where(
            or(
              ilike(orders.orderNumber, pattern),
              ilike(orders.contactName, pattern),
              ...(canCustomerPii
                ? [
                    ilike(orders.contactEmail, pattern),
                    ilike(orders.contactPhone, pattern),
                  ]
                : []),
            ),
          )
          .orderBy(desc(orders.placedAt))
          .limit(6)
      : Promise.resolve([]),

    canProducts
      ? db
          .select({
            id: products.id,
            name: products.name,
            slug: products.slug,
            status: products.status,
            minPricePaise: products.minPricePaise,
            sku: productVariants.sku,
          })
          .from(products)
          .leftJoin(productVariants, eq(productVariants.productId, products.id))
          .where(
            or(
              ilike(products.name, pattern),
              ilike(products.slug, pattern),
              ilike(productVariants.sku, pattern),
              sql`array_to_string(${products.tags}, ' ') ILIKE ${pattern}`,
            ),
          )
          .orderBy(desc(products.updatedAt))
          .limit(20)
      : Promise.resolve([]),

    canCustomers
      ? db
          .select({
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            status: user.status,
          })
          .from(user)
          .leftJoin(
            staffMembers,
            and(
              eq(staffMembers.userId, user.id),
              eq(staffMembers.isActive, true),
            ),
          )
          .where(
            and(
              isNull(staffMembers.userId),
              or(
                ilike(user.name, pattern),
                ilike(user.email, pattern),
                ilike(user.phone, pattern),
              ),
            ),
          )
          .orderBy(desc(user.createdAt))
          .limit(6)
      : Promise.resolve([]),
  ]);

  // Deduplicate products while preserving matchedSku when SKU matched
  const productMap = new Map<string, AdminSearchProductResult>();
  const lowerQ = q.toLowerCase();
  for (const row of productRows) {
    const skuMatched =
      row.sku && row.sku.toLowerCase().includes(lowerQ) ? row.sku : null;
    const existing = productMap.get(row.id);
    if (!existing) {
      productMap.set(row.id, {
        id: row.id,
        name: row.name,
        slug: row.slug,
        status: row.status,
        minPricePaise: row.minPricePaise,
        matchedSku: skuMatched ?? row.sku ?? null,
      });
    } else if (skuMatched && (!existing.matchedSku || !existing.matchedSku.toLowerCase().includes(lowerQ))) {
      existing.matchedSku = skuMatched;
    }
    if (productMap.size >= 6 && !existing) {
      // Allow remaining rows only if updating matchedSku on already collected items
      continue;
    }
  }

  return {
    query: q,
    orders: orderRows.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalPaise: o.totalPaise,
      placedAt: o.placedAt,
      customerLabel: o.contactName,
    })),
    products: Array.from(productMap.values()).slice(0, 6),
    customers: customerRows.map((c) => ({
      id: c.id,
      name: c.name,
      email: canCustomerPii ? c.email : maskEmail(c.email),
      phone: canCustomerPii ? c.phone : maskPhone(c.phone),
      status: c.status,
      piiMasked: !canCustomerPii,
    })),
  };
}
