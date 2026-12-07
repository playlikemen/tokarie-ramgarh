import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  deltaPercent?: number | null;
  hint?: string;
  href?: string;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}

export function StatCard({
  label,
  value,
  deltaPercent,
  hint,
  href,
  icon: Icon,
  className,
}: StatCardProps) {
  const hasDelta =
    typeof deltaPercent === "number" && Number.isFinite(deltaPercent);
  const positive = hasDelta && deltaPercent > 0;
  const negative = hasDelta && deltaPercent < 0;

  const content = (
    <div
      className={cn(
        "flex h-full flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] transition-shadow",
        href && "hover:border-forest-500 hover:shadow-[var(--shadow-card-hover)]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
          {label}
        </p>
        {Icon ? (
          <span className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] bg-forest-100 text-forest-700">
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>

      <p className="font-display text-2xl text-ink-900 tabular-nums sm:text-3xl">
        {value}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {hasDelta ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-semibold tabular-nums",
              positive
                ? "text-forest-700"
                : negative
                  ? "text-danger-600"
                  : "text-ink-500",
            )}
          >
            {positive ? (
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            ) : negative ? (
              <ArrowDownRight className="size-3.5" aria-hidden="true" />
            ) : (
              <Minus className="size-3.5" aria-hidden="true" />
            )}
            <span>
              {positive ? "+" : ""}
              {deltaPercent.toFixed(1)}% vs prior
            </span>
          </span>
        ) : hint ? (
          <span className="text-ink-500">{hint}</span>
        ) : (
          <span />
        )}

        {hasDelta && hint ? <span className="text-ink-500">{hint}</span> : null}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
}
