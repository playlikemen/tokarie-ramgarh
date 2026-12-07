"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Boxes,
  History,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  adjustInventoryAction,
  getVariantMovementsAction,
} from "@/server/actions/admin/inventory";
import type {
  AdminInventoryRow,
  VariantInventoryMovementItem,
} from "@/server/services/admin-inventory";
import type {
  AdjustmentReason,
  AdminInventoryFilter,
} from "@/server/validators/admin-inventory";

interface InventoryManagerProps {
  rows: AdminInventoryRow[];
  total: number;
  summary: {
    totalVariants: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
  filter: AdminInventoryFilter;
  canAdjust: boolean;
}

export function buildAdminInventoryHref(
  base: AdminInventoryFilter,
  patch: Partial<AdminInventoryFilter>,
): string {
  const merged = { ...base, ...patch };
  const sp = new URLSearchParams();
  if (merged.q) sp.set("q", merged.q);
  if (merged.status !== "all") sp.set("status", merged.status);
  if (merged.sort !== "available") sp.set("sort", merged.sort);
  if (merged.sortDir !== "asc") sp.set("sortDir", merged.sortDir);
  if (merged.page > 1) sp.set("page", String(merged.page));
  if (merged.pageSize !== 20) sp.set("pageSize", String(merged.pageSize));
  const qs = sp.toString();
  return qs ? `/admin/inventory?${qs}` : "/admin/inventory";
}

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

export function InventoryManager({
  rows,
  total,
  summary,
  filter,
  canAdjust,
}: InventoryManagerProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(filter.q ?? "");

  // Adjust dialog state
  const [adjustTarget, setAdjustTarget] = useState<AdminInventoryRow | null>(
    null,
  );
  const [mode, setMode] = useState<"delta" | "set">("delta");
  const [amountStr, setAmountStr] = useState("0");
  const [reason, setReason] = useState<AdjustmentReason>("restock");
  const [thresholdStr, setThresholdStr] = useState("5");
  const [note, setNote] = useState("");
  const [adjustSaving, setAdjustSaving] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  // Movement history modal state
  const [historyTarget, setHistoryTarget] = useState<AdminInventoryRow | null>(
    null,
  );
  const [historyLoading, setHistoryLoading] = useState(false);
  const [movements, setMovements] = useState<VariantInventoryMovementItem[]>(
    [],
  );
  const [historyError, setHistoryError] = useState<string | null>(null);

  function openAdjust(row: AdminInventoryRow) {
    setAdjustTarget(row);
    setMode("delta");
    setAmountStr("0");
    setReason("restock");
    setThresholdStr(String(row.lowStockThreshold));
    setNote("");
    setAdjustError(null);
  }

  async function openHistory(row: AdminInventoryRow) {
    setHistoryTarget(row);
    setHistoryLoading(true);
    setHistoryError(null);
    setMovements([]);
    try {
      const res = await getVariantMovementsAction({
        variantId: row.variantId,
        limit: 30,
      });
      if (!res.ok) {
        setHistoryError(res.error.message);
        return;
      }
      setMovements(res.data);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleAdjustSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustTarget) return;
    setAdjustError(null);

    const parsedAmount = Number(amountStr);
    if (!Number.isInteger(parsedAmount)) {
      setAdjustError("Quantity must be a whole number.");
      return;
    }
    const parsedThreshold = Number(thresholdStr);
    const lowStockThreshold =
      thresholdStr.trim() !== "" &&
      Number.isInteger(parsedThreshold) &&
      parsedThreshold >= 0
        ? parsedThreshold
        : undefined;

    setAdjustSaving(true);
    try {
      const res = await adjustInventoryAction({
        variantId: adjustTarget.variantId,
        mode,
        amount: parsedAmount,
        reason,
        note: note.trim(),
        ...(lowStockThreshold !== undefined ? { lowStockThreshold } : {}),
      });
      if (!res.ok) {
        setAdjustError(res.error.message);
        toast.error(res.error.message);
        return;
      }
      toast.success(
        `Updated ${adjustTarget.sku}: on-hand is now ${res.data.onHand} (${res.data.available} available).`,
      );
      setAdjustTarget(null);
      router.refresh();
    } finally {
      setAdjustSaving(false);
    }
  }

  const parsedPreviewAmount = Number(amountStr);
  const previewOnHand =
    adjustTarget && Number.isInteger(parsedPreviewAmount)
      ? mode === "set"
        ? parsedPreviewAmount
        : adjustTarget.onHand + parsedPreviewAmount
      : null;
  const previewBelowReserved =
    adjustTarget && previewOnHand !== null && previewOnHand < adjustTarget.reserved;

  const columns: DataTableColumn<AdminInventoryRow>[] = [
    {
      key: "sku",
      label: "SKU & Variant",
      sortKey: "sku",
      render: (row) => (
        <div className="min-w-[200px]">
          <p className="font-mono text-xs font-semibold text-forest-800">
            {row.sku}
          </p>
          <Link
            href={`/admin/products/${row.productId}`}
            className="font-medium text-ink-900 hover:text-forest-700 hover:underline underline-offset-4"
          >
            {row.productName}
          </Link>
          <p className="text-xs text-ink-600">{row.variantName}</p>
        </div>
      ),
    },
    {
      key: "on_hand",
      label: "On Hand",
      sortKey: "on_hand",
      align: "right",
      render: (row) => (
        <span className="font-medium tabular-nums text-ink-900">
          {row.onHand}
        </span>
      ),
    },
    {
      key: "reserved",
      label: "Reserved",
      sortKey: "reserved",
      align: "right",
      render: (row) => (
        <span className="tabular-nums text-ink-600">{row.reserved}</span>
      ),
    },
    {
      key: "available",
      label: "Available",
      sortKey: "available",
      align: "right",
      render: (row) => (
        <span className="font-semibold tabular-nums text-ink-900">
          {row.available}
        </span>
      ),
    },
    {
      key: "threshold",
      label: "Threshold",
      align: "right",
      render: (row) => (
        <span className="tabular-nums text-ink-600">
          {row.lowStockThreshold}
        </span>
      ),
    },
    {
      key: "state",
      label: "Stock State",
      render: (row) =>
        row.stockState === "out_of_stock" ? (
          <Badge variant="danger">Out of Stock</Badge>
        ) : row.stockState === "low_stock" ? (
          <Badge variant="warning">Low Stock</Badge>
        ) : (
          <Badge variant="success">In Stock</Badge>
        ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          {canAdjust ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openAdjust(row)}
            >
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>Adjust</span>
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void openHistory(row)}
          >
            <History className="size-3.5" aria-hidden="true" />
            <span>History</span>
          </Button>
        </div>
      ),
    },
  ];

  const hasFilters = Boolean(filter.q || filter.status !== "all");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                key: "all",
                label: `All (${summary.totalVariants})`,
              },
              {
                key: "low",
                label: `Low Stock (${summary.lowStockCount})`,
              },
              {
                key: "out",
                label: `Out of Stock (${summary.outOfStockCount})`,
              },
              {
                key: "in_stock",
                label: "Healthy Stock",
              },
            ] as const
          ).map((tab) => (
            <Link
              key={tab.key}
              href={buildAdminInventoryHref(filter, {
                status: tab.key,
                page: 1,
              })}
              className={cn(
                "inline-flex min-h-9 items-center rounded-[var(--radius-sm)] border px-3 text-xs font-semibold transition-colors",
                filter.status === tab.key
                  ? "border-forest-700 bg-forest-700 text-cream-50"
                  : "border-beige-300 bg-cream-100 text-ink-900 hover:bg-beige-200",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            router.push(
              buildAdminInventoryHref(filter, {
                q: searchInput.trim() || undefined,
                page: 1,
              }),
            );
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search SKU or product..."
              aria-label="Search inventory by SKU or product"
              className="min-h-9 w-56 pl-9"
            />
          </div>
          <Button type="submit" size="sm" variant="primary">
            Search
          </Button>
          {hasFilters ? (
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/inventory">
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset</span>
              </Link>
            </Button>
          ) : null}
        </form>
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
          buildAdminInventoryHref(filter, {
            page: patch.page,
            pageSize: patch.pageSize as 20 | 50 | 100 | undefined,
            sort: patch.sort as AdminInventoryFilter["sort"] | undefined,
            sortDir: patch.sortDir,
          })
        }
        emptyState={
          <EmptyState
            icon={Boxes}
            title="No matching inventory records"
            description={
              hasFilters
                ? "Try clearing your search or status filter."
                : "Create products with variants to manage stock levels here."
            }
            actionLabel={hasFilters ? "Clear filters" : "Go to Products"}
            actionHref={hasFilters ? "/admin/inventory" : "/admin/products"}
          />
        }
      />

      {/* Adjust Stock Dialog */}
      <Dialog
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => {
          if (!open) setAdjustTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
            <DialogDescription>
              {adjustTarget
                ? `${adjustTarget.productName} — ${adjustTarget.variantName} (${adjustTarget.sku})`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {adjustTarget ? (
            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200/40 p-3 text-center text-xs tabular-nums">
                <div>
                  <p className="text-ink-600">On Hand</p>
                  <p className="text-base font-semibold text-ink-900">
                    {adjustTarget.onHand}
                  </p>
                </div>
                <div>
                  <p className="text-ink-600">Reserved</p>
                  <p className="text-base font-semibold text-ink-900">
                    {adjustTarget.reserved}
                  </p>
                </div>
                <div>
                  <p className="text-ink-600">Available</p>
                  <p className="text-base font-semibold text-forest-700">
                    {adjustTarget.available}
                  </p>
                </div>
              </div>

              {adjustError ? (
                <p
                  role="alert"
                  className="rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100/70 px-3 py-2 text-xs font-medium text-danger-600"
                >
                  {adjustError}
                </p>
              ) : null}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={mode === "delta" ? "primary" : "outline"}
                  onClick={() => setMode("delta")}
                >
                  Add / Subtract (+/-)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={mode === "set" ? "primary" : "outline"}
                  onClick={() => {
                    setMode("set");
                    setAmountStr(String(adjustTarget.onHand));
                  }}
                >
                  Set Exact On-Hand
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="inv-adjust-amount"
                  label={mode === "delta" ? "Delta (+/-)" : "New On-Hand"}
                  required
                  hint={
                    previewOnHand !== null
                      ? `Resulting on-hand: ${previewOnHand}`
                      : undefined
                  }
                  error={
                    previewBelowReserved
                      ? `Cannot go below ${adjustTarget.reserved} reserved.`
                      : undefined
                  }
                >
                  <Input
                    type="number"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    required
                  />
                </Field>

                <Field id="inv-adjust-reason" label="Reason" required>
                  <Select
                    value={reason}
                    onValueChange={(v) => setReason(v as AdjustmentReason)}
                  >
                    <SelectTrigger id="inv-adjust-reason">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="restock">Restock</SelectItem>
                      <SelectItem value="adjustment">Adjustment</SelectItem>
                      <SelectItem value="damage">Damage / Spoilage</SelectItem>
                      <SelectItem value="initial">Initial Count</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <Field
                id="inv-adjust-threshold"
                label="Low-Stock Threshold"
                hint="Optional update to low-stock alert threshold."
              >
                <Input
                  type="number"
                  min="0"
                  value={thresholdStr}
                  onChange={(e) => setThresholdStr(e.target.value)}
                />
              </Field>

              <Field id="inv-adjust-note" label="Audit Note" required>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  required
                  placeholder="Describe why stock is changing (e.g. Received 20 jars from batch #12)"
                />
              </Field>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAdjustTarget(null)}
                  disabled={adjustSaving}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={adjustSaving}>
                  Save Adjustment
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Movement History Dialog */}
      <Dialog
        open={Boolean(historyTarget)}
        onOpenChange={(open) => {
          if (!open) setHistoryTarget(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Inventory Movement History</DialogTitle>
            <DialogDescription>
              {historyTarget
                ? `${historyTarget.productName} — ${historyTarget.variantName} (${historyTarget.sku})`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {historyLoading ? (
            <div className="space-y-2 py-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : historyError ? (
            <p className="text-sm text-danger-600">{historyError}</p>
          ) : movements.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-600">
              No stock movements recorded for this variant yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When (IST)</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">On-Hand</TableHead>
                  <TableHead className="text-right">Reserved</TableHead>
                  <TableHead>Actor / Order</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="whitespace-nowrap text-xs text-ink-600">
                      {formatDateTime(m.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {m.reason.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-semibold",
                        m.deltaOnHand > 0
                          ? "text-forest-700"
                          : m.deltaOnHand < 0
                            ? "text-danger-600"
                            : "text-ink-500",
                      )}
                    >
                      {m.deltaOnHand > 0 ? `+${m.deltaOnHand}` : m.deltaOnHand}
                    </TableCell>
                    <TableCell className="text-right text-ink-600">
                      {m.deltaReserved > 0
                        ? `+${m.deltaReserved}`
                        : m.deltaReserved}
                    </TableCell>
                    <TableCell className="text-xs">
                      <p className="font-medium text-ink-900">
                        {m.actorName ?? "System"}
                      </p>
                      {m.orderId ? (
                        <Link
                          href={`/admin/orders/${m.orderId}`}
                          className="text-forest-700 hover:underline"
                        >
                          {m.orderNumber ?? "View order"}
                        </Link>
                      ) : null}
                    </TableCell>
                    <TableCell className="max-w-[200px] text-xs text-ink-600">
                      {m.note ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
