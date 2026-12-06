import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingProps {
  average: number | string;
  count: number;
  className?: string;
  showEmptyLabel?: boolean;
}

export function Rating({
  average,
  count,
  className,
  showEmptyLabel = false,
}: RatingProps) {
  const numAvg = typeof average === "string" ? Number(average) : average;

  if (count <= 0) {
    if (!showEmptyLabel) return null;
    return (
      <span className={cn("text-xs text-ink-500", className)}>
        No reviews yet
      </span>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 text-sm tabular-nums",
        className,
      )}
      aria-label={`Rated ${numAvg.toFixed(1)} out of 5 from ${count} reviews`}
    >
      <Star
        className="size-4 fill-terracotta-500 text-terracotta-500"
        aria-hidden="true"
      />
      <span className="font-semibold text-ink-900">{numAvg.toFixed(1)}</span>
      <span className="text-ink-500">({count})</span>
    </div>
  );
}
