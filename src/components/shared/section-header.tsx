import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  href,
  linkLabel = "View all",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="text-eyebrow text-terracotta-600">{eyebrow}</p>
        ) : null}
        <h2 className="text-h2 mt-1 text-ink-900">{title}</h2>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-ink-600 sm:text-base">{subtitle}</p>
        ) : null}
      </div>
      {href ? (
        <Link
          href={href}
          className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-forest-700 transition-colors hover:text-forest-800 hover:underline underline-offset-4 sm:self-auto"
        >
          <span>{linkLabel}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
