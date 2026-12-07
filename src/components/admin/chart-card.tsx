"use client";

import { useState } from "react";
import { BarChart3, Table as TableIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  subtitle?: string;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
  tableFallback?: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  isEmpty = false,
  emptyMessage = "No recorded data in this period.",
  children,
  tableFallback,
  className,
}: ChartCardProps) {
  const [showTable, setShowTable] = useState(false);

  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg text-ink-900">{title}</h2>
          {subtitle ? (
            <p className="text-xs text-ink-600">{subtitle}</p>
          ) : null}
        </div>

        {!isEmpty && tableFallback ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowTable((prev) => !prev)}
            aria-label={showTable ? "Show chart view" : "Show accessible table view"}
          >
            {showTable ? (
              <>
                <BarChart3 className="size-3.5" aria-hidden="true" />
                <span>Chart</span>
              </>
            ) : (
              <>
                <TableIcon className="size-3.5" aria-hidden="true" />
                <span>Table</span>
              </>
            )}
          </Button>
        ) : null}
      </div>

      {isEmpty ? (
        <div className="flex h-56 items-center justify-center rounded-[var(--radius-sm)] border border-dashed border-beige-300 bg-beige-200/30 p-6 text-center text-sm text-ink-500">
          {emptyMessage}
        </div>
      ) : showTable && tableFallback ? (
        <div className="max-h-72 overflow-auto">{tableFallback}</div>
      ) : (
        <div className="min-h-64 w-full">{children}</div>
      )}
    </section>
  );
}
