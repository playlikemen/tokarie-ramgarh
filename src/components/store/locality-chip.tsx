import Link from "next/link";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LocalitySummary } from "@/server/services/sellers";

interface LocalityChipProps {
  locality: LocalitySummary;
  href?: string;
  className?: string;
}

const showDemoBadges = process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false";

export function LocalityChip({
  locality,
  href,
  className,
}: LocalityChipProps) {
  return (
    <Link
      href={href ?? `/localities/${locality.slug}`}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border border-beige-300 bg-cream-50 px-4 py-2 text-sm font-medium text-ink-900 shadow-xs transition-colors hover:border-forest-700 hover:bg-forest-100/50",
        className,
      )}
    >
      <MapPin className="size-4 text-terracotta-600" aria-hidden="true" />
      <span>{locality.name}</span>
      <span className="text-xs text-ink-600 tabular-nums">
        ({locality.productCount})
      </span>
      {locality.isDemo && showDemoBadges ? (
        <Badge variant="demo" className="ml-0.5">
          Demo
        </Badge>
      ) : null}
    </Link>
  );
}
