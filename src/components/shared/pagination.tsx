import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  buildHref: (page: number) => string;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  buildHref,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: Array<number | "ellipsis"> = [];
  for (let p = 1; p <= totalPages; p += 1) {
    if (
      p === 1 ||
      p === totalPages ||
      (p >= currentPage - 1 && p <= currentPage + 1)
    ) {
      pages.push(p);
    } else if (pages[pages.length - 1] !== "ellipsis") {
      pages.push("ellipsis");
    }
  }

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-wrap items-center justify-center gap-1.5",
        className,
      )}
    >
      {currentPage > 1 ? (
        <Button asChild variant="outline" size="sm" className="min-h-11 px-3">
          <Link href={buildHref(currentPage - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Previous</span>
          </Link>
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled
          className="min-h-11 px-3"
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Button>
      )}

      {pages.map((item, idx) =>
        item === "ellipsis" ? (
          <span
            key={`e-${idx}`}
            aria-hidden="true"
            className="px-2 text-sm text-ink-500"
          >
            ...
          </span>
        ) : item === currentPage ? (
          <span
            key={item}
            aria-current="page"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-md)] bg-forest-700 px-3 text-sm font-semibold text-cream-50 tabular-nums"
          >
            {item}
          </span>
        ) : (
          <Button
            key={item}
            asChild
            variant="outline"
            size="sm"
            className="min-h-11 min-w-11 tabular-nums"
          >
            <Link href={buildHref(item)} aria-label={`Page ${item}`}>
              {item}
            </Link>
          </Button>
        ),
      )}

      {currentPage < totalPages ? (
        <Button asChild variant="outline" size="sm" className="min-h-11 px-3">
          <Link href={buildHref(currentPage + 1)} aria-label="Next page">
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled
          className="min-h-11 px-3"
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      )}
    </nav>
  );
}
