import Image from "next/image";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  tone?: "dark" | "light";
  showTagline?: boolean;
}

export function Logo({
  className,
  tone = "dark",
  showTagline = false,
}: LogoProps) {
  const textColor = tone === "light" ? "text-cream-50" : "text-forest-800";
  const subColor = tone === "light" ? "text-cream-100/80" : "text-ink-600";

  return (
    <span className={cn("inline-flex items-center gap-2 sm:gap-2.5", className)}>
      <span
        className={cn(
          "relative inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] bg-cream-50 p-0.5 sm:size-9",
          tone === "light"
            ? "shadow-xs"
            : "ring-1 ring-beige-300/80",
        )}
      >
        <Image
          src="/images/tokrie-logo.png"
          alt=""
          width={36}
          height={36}
          className="size-full object-contain"
          priority
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-sm tracking-tight whitespace-nowrap sm:text-xl",
            textColor,
          )}
        >
          Ramgarh की Tokrie
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-0.5 hidden text-[11px] font-medium sm:block",
              subColor,
            )}
          >
            Ramgarh ka apna local bazaar
          </span>
        ) : null}
      </span>
    </span>
  );
}
