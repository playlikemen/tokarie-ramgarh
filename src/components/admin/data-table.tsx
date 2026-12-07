"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortKey?: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: DataTableColumn<T>[];
  total: number;
  page: number;
  pageSize: number;
  sort?: string;
  sortDir?: "asc" | "desc";
  buildHref: (patch: {
    page?: number;
    pageSize?: number;
    sort?: string;
    sortDir?: "asc" | "desc";
  }) => string;
  emptyState?: React.ReactNode;
  bulkActions?: (selectedIds: string[], clearSelection: () => void) => React.ReactNode;
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  total,
  page,
  pageSize,
  sort,
  sortDir = "desc",
  buildHref,
  emptyState,
  bulkActions,
}: DataTableProps<T>) {
  const [selected, setSelected] = useState<string[]>([]);

  const visibleIds = rows.map((r) => r.id);
  const activeSelected = selected.filter((id) => visibleIds.includes(id));
  const allChecked =
    visibleIds.length > 0 && activeSelected.length === visibleIds.length;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? visibleIds : []);
  }

  function toggleOne(id: string, checked: boolean) {
    setSelected((prev) =>
      checked
        ? Array.from(new Set([...prev, id]))
        : prev.filter((item) => item !== id),
    );
  }

  return (
    <div className="space-y-3">
      {bulkActions && activeSelected.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-forest-600/30 bg-forest-100/50 px-4 py-2.5 text-sm">
          <span className="font-semibold text-forest-800 tabular-nums">
            {activeSelected.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActions(activeSelected, () => setSelected([]))}
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 shadow-[var(--shadow-card)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 border-b border-beige-300 bg-beige-200/70 text-xs font-semibold tracking-[0.04em] text-ink-700 uppercase">
            <tr>
              {bulkActions ? (
                <th className="w-11 px-4 py-3">
                  <Checkbox
                    checked={allChecked}
                    onCheckedChange={(v) => toggleAll(v === true)}
                    aria-label="Select all rows"
                  />
                </th>
              ) : null}
              {columns.map((col) => {
                const isSorted = col.sortKey && sort === col.sortKey;
                const nextDir =
                  isSorted && sortDir === "desc" ? "asc" : "desc";
                return (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-3 whitespace-nowrap",
                      col.align === "right" && "text-right",
                      col.className,
                    )}
                  >
                    {col.sortKey ? (
                      <Link
                        href={buildHref({
                          sort: col.sortKey,
                          sortDir: nextDir,
                          page: 1,
                        })}
                        className="inline-flex items-center gap-1 hover:text-forest-700"
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="size-3.5" aria-hidden="true" />
                          )
                        ) : null}
                      </Link>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-beige-300">
            {rows.map((row) => {
              const checked = activeSelected.includes(row.id);
              return (
                <tr
                  key={row.id}
                  className={cn(
                    "transition-colors hover:bg-beige-200/35",
                    checked && "bg-forest-100/30",
                  )}
                >
                  {bulkActions ? (
                    <td className="px-4 py-3">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => toggleOne(row.id, v === true)}
                        aria-label={`Select row ${row.id}`}
                      />
                    </td>
                  ) : null}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-3 align-middle",
                        col.align === "right" && "text-right",
                        col.className,
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-600">
        <p className="tabular-nums">
          Showing page <strong className="text-ink-900">{page}</strong> of{" "}
          <strong className="text-ink-900">{totalPages}</strong> ({total}{" "}
          {total === 1 ? "record" : "records"})
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-ink-500">Rows:</span>
          {[20, 50, 100].map((sz) => (
            <Link
              key={sz}
              href={buildHref({ pageSize: sz, page: 1 })}
              className={cn(
                "rounded px-2 py-1 tabular-nums",
                pageSize === sz
                  ? "bg-forest-700 font-semibold text-cream-50"
                  : "border border-beige-300 bg-cream-50 hover:bg-beige-200",
              )}
            >
              {sz}
            </Link>
          ))}

          <div className="flex items-center gap-1 pl-2">
            {page > 1 ? (
              <Button asChild variant="outline" size="sm">
                <Link href={buildHref({ page: page - 1 })}>
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span>Prev</span>
                </Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" size="sm" disabled>
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span>Prev</span>
              </Button>
            )}

            {page < totalPages ? (
              <Button asChild variant="outline" size="sm">
                <Link href={buildHref({ page: page + 1 })}>
                  <span>Next</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" size="sm" disabled>
                <span>Next</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
