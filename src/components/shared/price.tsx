import { Badge } from "@/components/ui/badge";
import { discountPercent, formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

interface PriceProps {
  pricePaise: number;
  mrpPaise?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Price({
  pricePaise,
  mrpPaise,
  size = "md",
  className,
}: PriceProps) {
  const hasDiscount = Boolean(mrpPaise && mrpPaise > pricePaise);
  const pct =
    hasDiscount && mrpPaise ? discountPercent(mrpPaise, pricePaise) : 0;

  const priceSize =
    size === "lg"
      ? "font-display text-2xl sm:text-3xl text-ink-900"
      : size === "sm"
        ? "text-sm font-semibold text-ink-900"
        : "text-base font-semibold text-ink-900";

  return (
    <div
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums",
        className,
      )}
    >
      <span className={priceSize}>{formatINR(pricePaise)}</span>
      {hasDiscount && mrpPaise ? (
        <span className="text-sm text-ink-500 line-through">
          {formatINR(mrpPaise)}
        </span>
      ) : null}
      {pct > 0 ? (
        <Badge variant="accent" className="font-semibold">
          {pct}% off
        </Badge>
      ) : null}
    </div>
  );
}
