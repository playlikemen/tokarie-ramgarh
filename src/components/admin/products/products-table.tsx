"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Eye,
  Package,
  Pencil,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatINR } from "@/lib/money";
import {
  archiveProductAction,
  bulkUpdateProductsAction,
  deleteProductAction,
  restoreProductAction,
} from "@/server/actions/admin/products";
import type {
  AdminCatalogFormOptions,
  AdminProductListItem,
} from "@/server/services/admin-catalog";
import type { AdminProductListFilter } from "@/server/validators/admin-catalog";

interface ProductsTableProps {
  rows: AdminProductListItem[];
  total: number;
  filter: AdminProductListFilter;
  options: AdminCatalogFormOptions;
  canWrite: boolean;
  canDelete: boolean;
}

export function buildAdminProductsHref(
  base: AdminProductListFilter,
  patch: Partial<AdminProductListFilter>,
): string {
  const merged = { ...base, ...patch };
  const sp = new URLSearchParams();
  if (merged.q) sp.set("q", merged.q);
  if (merged.status !== "all") sp.set("status", merged.status);
  if (merged.categoryId) sp.set("categoryId", merged.categoryId);
  if (merged.sellerId) sp.set("sellerId", merged.sellerId);
  if (merged.stockState !== "all") sp.set("stockState", merged.stockState);
  if (merged.featured !== "all") sp.set("featured", merged.featured);
  if (merged.bestseller !== "all") sp.set("bestseller", merged.bestseller);
  if (merged.demo !== "all") sp.set("demo", merged.demo);
  if (merged.sort !== "created_at") sp.set("sort", merged.sort);
  if (merged.sortDir !== "desc") sp.set("sortDir", merged.sortDir);
  if (merged.page > 1) sp.set("page", String(merged.page));
  if (merged.pageSize !== 20) sp.set("pageSize", String(merged.pageSize));
  const qs = sp.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

export function ProductsTable({
  rows,
  total,
  filter,
  options,
  canWrite,
  canDelete,
}: ProductsTableProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(filter.q ?? "");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState("");

  function navigateWithPatch(patch: Partial<AdminProductListFilter>) {
    router.push(buildAdminProductsHref(filter, { ...patch, page: patch.page ?? 1 }));
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateWithPatch({ q: searchInput.trim() || undefined, page: 1 });
  }

  const hasActiveFilters = Boolean(
    filter.q ||
      filter.status !== "all" ||
      filter.categoryId ||
      filter.sellerId ||
      filter.stockState !== "all" ||
      filter.featured !== "all" ||
      filter.bestseller !== "all" ||
      filter.demo !== "all",
  );

  async function runBulkAction(
    ids: string[],
    clearSelection: () => void,
    action: "publish" | "archive" | "feature" | "unfeature" | "setCategory",
    categoryId?: string,
  ) {
    setBulkBusy(true);
    try {
      const res = await bulkUpdateProductsAction({
        ids,
        action,
        ...(categoryId ? { categoryId } : {}),
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(`Updated ${res.data.updatedCount} product(s).`);
      clearSelection();
      router.refresh();
    } finally {
      setBulkBusy(false);
    }
  }

  const parentNameMap = new Map(
    options.categories.map((c) => [c.id, c.name]),
  );

  const columns: DataTableColumn<AdminProductListItem>[] = [
    {
      key: "product",
      label: "Product",
      sortKey: "name",
      render: (row) => (
        <div className="flex min-w-[220px] items-center gap-3">
          <div className="relative size-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
            <Image
              src={
                row.primaryImageUrl ?? "/images/placeholders/basket-weave.svg"
              }
              alt={row.primaryImageAlt}
              fill
              sizes="48px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <Link
              href={`/admin/products/${row.id}`}
              className="block truncate font-semibold text-ink-900 hover:text-forest-700 hover:underline underline-offset-4"
            >
              {row.name}
            </Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-600">
              {row.primarySku ? <span>SKU: {row.primarySku}</span> : null}
              <span>· {row.variantCount} variant(s)</span>
              {row.isFeatured ? (
                <Badge variant="default" className="text-[10px]">
                  Featured
                </Badge>
              ) : null}
              {row.isBestseller ? (
                <Badge variant="accent" className="text-[10px]">
                  Bestseller
                </Badge>
              ) : null}
              {row.isDemo ? (
                <Badge variant="demo" className="text-[10px]">
                  Demo
                </Badge>
              ) : null}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "organisation",
      label: "Category & Seller",
      render: (row) => (
        <div className="min-w-[140px] space-y-0.5">
          <p className="text-sm font-medium text-ink-900">{row.categoryName}</p>
          <p className="text-xs text-ink-600">{row.sellerName}</p>
        </div>
      ),
    },
    {
      key: "price",
      label: "Price",
      sortKey: "price",
      align: "right",
      render: (row) => (
        <div className="space-y-0.5 text-right tabular-nums">
          <p className="font-semibold text-ink-900">
            {formatINR(row.minPricePaise)}
          </p>
          {row.maxMrpPaise > row.minPricePaise ? (
            <p className="text-xs text-ink-500 line-through">
              {formatINR(row.maxMrpPaise)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "stock",
      label: "Available",
      sortKey: "stock",
      align: "right",
      render: (row) => (
        <div className="flex flex-col items-end gap-1 tabular-nums">
          <span className="font-semibold text-ink-900">
            {row.totalAvailable}
          </span>
          {row.totalAvailable <= 0 ? (
            <Badge variant="danger">Out of stock</Badge>
          ) : row.hasLowStock ? (
            <Badge variant="warning">Low stock</Badge>
          ) : (
            <Badge variant="success">In stock</Badge>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "sold",
      label: "Sold",
      sortKey: "sold_count",
      align: "right",
      render: (row) => (
        <span className="font-medium text-ink-900 tabular-nums">
          {row.soldCount}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/products/${row.id}`}>
              {canWrite ? (
                <>
                  <Pencil className="size-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </>
              ) : (
                <>
                  <Eye className="size-3.5" aria-hidden="true" />
                  <span>View</span>
                </>
              )}
            </Link>
          </Button>

          {canWrite && row.status !== "archived" ? (
            <ConfirmDialog
              title={`Archive "${row.name}"?`}
              description="Archiving removes this product from the public storefront and search results while keeping all historical order snapshots intact."
              confirmLabel="Archive"
              destructive
              onConfirm={async () => {
                const res = await archiveProductAction({ id: row.id });
                if (!res.ok) {
                  toast.error(res.error.message);
                  return;
                }
                toast.success("Product archived.");
                router.refresh();
              }}
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Archive ${row.name}`}
                >
                  <Archive className="size-4 text-ink-600" aria-hidden="true" />
                </Button>
              }
            />
          ) : null}

          {canWrite && row.status === "archived" ? (
            <ConfirmDialog
              title={`Restore "${row.name}"?`}
              description="Restoring moves this product out of archive into Draft status so you can review and publish it."
              confirmLabel="Restore to Draft"
              onConfirm={async () => {
                const res = await restoreProductAction({
                  id: row.id,
                  status: "draft",
                });
                if (!res.ok) {
                  toast.error(res.error.message);
                  return;
                }
                toast.success("Product restored to draft.");
                router.refresh();
              }}
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Restore ${row.name}`}
                >
                  <ArchiveRestore
                    className="size-4 text-forest-700"
                    aria-hidden="true"
                  />
                </Button>
              }
            />
          ) : null}

          {canDelete && !row.hasOrders ? (
            <ConfirmDialog
              title={`Permanently delete "${row.name}"?`}
              description="This product has no order history and will be permanently removed along with its variants, images, and inventory history."
              confirmLabel="Delete Permanently"
              destructive
              onConfirm={async () => {
                const res = await deleteProductAction({ id: row.id });
                if (!res.ok) {
                  toast.error(res.error.message);
                  return;
                }
                toast.success("Product deleted.");
                router.refresh();
              }}
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${row.name}`}
                >
                  <Trash2
                    className="size-4 text-danger-600"
                    aria-hidden="true"
                  />
                </Button>
              }
            />
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by product name, SKU, or tag..."
              aria-label="Search products by name, SKU, or tag"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="primary">
            Search
          </Button>
          {hasActiveFilters ? (
            <Button asChild variant="outline">
              <Link href="/admin/products">
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Reset</span>
              </Link>
            </Button>
          ) : null}
        </form>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <Select
            value={filter.status}
            onValueChange={(val) =>
              navigateWithPatch({
                status: val as AdminProductListFilter["status"],
              })
            }
          >
            <SelectTrigger size="sm" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filter.categoryId ?? "all"}
            onValueChange={(val) =>
              navigateWithPatch({
                categoryId: val === "all" ? undefined : val,
              })
            }
          >
            <SelectTrigger size="sm" aria-label="Filter by category">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {options.categories.map((c) => {
                const parent = c.parentId ? parentNameMap.get(c.parentId) : null;
                return (
                  <SelectItem key={c.id} value={c.id}>
                    {parent ? `${parent} › ${c.name}` : c.name}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          <Select
            value={filter.sellerId ?? "all"}
            onValueChange={(val) =>
              navigateWithPatch({
                sellerId: val === "all" ? undefined : val,
              })
            }
          >
            <SelectTrigger size="sm" aria-label="Filter by seller">
              <SelectValue placeholder="Seller" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sellers</SelectItem>
              {options.sellers.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.businessName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filter.stockState}
            onValueChange={(val) =>
              navigateWithPatch({
                stockState: val as AdminProductListFilter["stockState"],
              })
            }
          >
            <SelectTrigger size="sm" aria-label="Filter by stock state">
              <SelectValue placeholder="Stock state" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stock States</SelectItem>
              <SelectItem value="in_stock">In Stock</SelectItem>
              <SelectItem value="low_stock">Low Stock</SelectItem>
              <SelectItem value="out_of_stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filter.featured}
            onValueChange={(val) =>
              navigateWithPatch({
                featured: val as AdminProductListFilter["featured"],
              })
            }
          >
            <SelectTrigger size="sm" aria-label="Filter by featured">
              <SelectValue placeholder="Featured" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Featured: All</SelectItem>
              <SelectItem value="yes">Featured Only</SelectItem>
              <SelectItem value="no">Not Featured</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filter.bestseller}
            onValueChange={(val) =>
              navigateWithPatch({
                bestseller: val as AdminProductListFilter["bestseller"],
              })
            }
          >
            <SelectTrigger size="sm" aria-label="Filter by bestseller">
              <SelectValue placeholder="Bestseller" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Bestseller: All</SelectItem>
              <SelectItem value="yes">Bestsellers Only</SelectItem>
              <SelectItem value="no">Not Bestseller</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filter.demo}
            onValueChange={(val) =>
              navigateWithPatch({
                demo: val as AdminProductListFilter["demo"],
              })
            }
          >
            <SelectTrigger size="sm" aria-label="Filter by demo flag">
              <SelectValue placeholder="Listing type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Demo &amp; Real</SelectItem>
              <SelectItem value="no">Real Only</SelectItem>
              <SelectItem value="yes">Demo Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        total={total}
        page={filter.page}
        pageSize={filter.pageSize}
        sort={filter.sort}
        sortDir={filter.sortDir}
        buildHref={(patch) =>
          buildAdminProductsHref(filter, {
            page: patch.page,
            pageSize: patch.pageSize as 20 | 50 | 100 | undefined,
            sort: patch.sort as AdminProductListFilter["sort"] | undefined,
            sortDir: patch.sortDir,
          })
        }
        emptyState={
          <EmptyState
            icon={Package}
            title="No matching products"
            description={
              hasActiveFilters
                ? "No products match your current search or filter settings."
                : "No products have been added yet."
            }
            actionLabel={
              hasActiveFilters
                ? "Clear filters"
                : canWrite
                  ? "Add first product"
                  : undefined
            }
            actionHref={
              hasActiveFilters
                ? "/admin/products"
                : canWrite
                  ? "/admin/products/new"
                  : undefined
            }
          />
        }
        bulkActions={
          canWrite
            ? (selectedIds, clearSelection) => (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={bulkBusy}
                    onClick={() =>
                      void runBulkAction(selectedIds, clearSelection, "publish")
                    }
                  >
                    Publish
                  </Button>
                  <ConfirmDialog
                    title={`Archive ${selectedIds.length} selected product(s)?`}
                    description="Archived products are hidden from the storefront while preserving order history."
                    confirmLabel="Archive Selected"
                    destructive
                    onConfirm={() =>
                      runBulkAction(selectedIds, clearSelection, "archive")
                    }
                    trigger={
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={bulkBusy}
                      >
                        Archive
                      </Button>
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={bulkBusy}
                    onClick={() =>
                      void runBulkAction(selectedIds, clearSelection, "feature")
                    }
                  >
                    <Star className="size-3.5" aria-hidden="true" />
                    <span>Feature</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={bulkBusy}
                    onClick={() =>
                      void runBulkAction(
                        selectedIds,
                        clearSelection,
                        "unfeature",
                      )
                    }
                  >
                    Unfeature
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Select
                      value={bulkCategoryId}
                      onValueChange={setBulkCategoryId}
                    >
                      <SelectTrigger
                        size="sm"
                        className="w-44"
                        aria-label="Bulk target category"
                      >
                        <SelectValue placeholder="Set category..." />
                      </SelectTrigger>
                      <SelectContent>
                        {options.categories.map((c) => {
                          const parent = c.parentId
                            ? parentNameMap.get(c.parentId)
                            : null;
                          return (
                            <SelectItem key={c.id} value={c.id}>
                              {parent ? `${parent} › ${c.name}` : c.name}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={bulkBusy || !bulkCategoryId}
                      onClick={() =>
                        void runBulkAction(
                          selectedIds,
                          clearSelection,
                          "setCategory",
                          bulkCategoryId,
                        )
                      }
                    >
                      Apply
                    </Button>
                  </div>
                </>
              )
            : undefined
        }
      />
    </div>
  );
}
