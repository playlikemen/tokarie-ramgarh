import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LocalitySummary } from "@/server/services/sellers";
import { LocalityChip } from "./locality-chip";

interface MadeInRamgarhBandProps {
  title: string;
  subtitle?: string;
  localities: LocalitySummary[];
  ctaHref?: string;
  ctaLabel?: string;
  buildLocalityHref?: (slug: string) => string;
}

export function MadeInRamgarhBand({
  title,
  subtitle,
  localities,
  ctaHref = "/#sellers-spotlight",
  ctaLabel = "Discover Local Sellers",
  buildLocalityHref,
}: MadeInRamgarhBandProps) {
  return (
    <section
      id="made-in-ramgarh"
      className="border-y border-beige-300 bg-beige-200/70 py-14 sm:py-16"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="max-w-xl space-y-3">
          <p className="text-eyebrow text-terracotta-600">Local Identity</p>
          <h2 className="text-h2 text-ink-900">{title}</h2>
          {subtitle ? (
            <p className="text-base text-ink-600">{subtitle}</p>
          ) : null}
          {localities.length > 0 ? (
            <div className="flex flex-wrap gap-2.5 pt-2">
              {localities.map((loc) => (
                <LocalityChip
                  key={loc.id}
                  locality={loc}
                  href={buildLocalityHref ? buildLocalityHref(loc.slug) : "/#sellers-spotlight"}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="shrink-0">
          <Button asChild variant="primary" size="lg">
            <Link href={ctaHref}>
              <span>{ctaLabel}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
