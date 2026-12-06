import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PublicSellerCard } from "@/server/services/sellers";

interface SellerCardProps {
  seller: PublicSellerCard;
  href?: string;
  className?: string;
}

const showDemoBadges = process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false";

export function SellerCard({
  seller,
  href,
  className,
}: SellerCardProps) {
  const resolvedHref = href ?? `/sellers/${seller.slug}`;
  return (
    <article
      className={cn(
        "flex flex-col justify-between rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] transition-shadow duration-150 hover:shadow-[var(--shadow-card-hover)]",
        className,
      )}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
            <Image
              src={
                seller.profileImageUrl ??
                "/images/placeholders/basket-weave.svg"
              }
              alt={`${seller.businessName} profile`}
              fill
              sizes="56px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            {seller.verification === "verified" ? (
              <Badge variant="verified">
                <BadgeCheck className="size-3" aria-hidden="true" />
                Verified
              </Badge>
            ) : null}
            {seller.isDemo && showDemoBadges ? (
              <Badge variant="demo">Demo</Badge>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="font-display text-lg text-ink-900">
            <Link href={resolvedHref} className="hover:text-forest-700 hover:underline underline-offset-4">
              {seller.businessName}
            </Link>
          </h3>
          {seller.localityName ? (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-600">
              <MapPin className="size-3 shrink-0 text-terracotta-600" aria-hidden="true" />
              <span>{seller.localityName}</span>
            </p>
          ) : null}
        </div>

        {seller.description ? (
          <p className="line-clamp-2 text-sm text-ink-600">
            {seller.description}
          </p>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-beige-300 pt-3 text-xs font-medium text-ink-600 tabular-nums">
        <span>
          {seller.productCount}{" "}
          {seller.productCount === 1 ? "listing" : "listings"}
        </span>
        <Link
          href={resolvedHref}
          className="font-semibold text-forest-700 hover:underline underline-offset-4"
        >
          View profile
        </Link>
      </div>
    </article>
  );
}
