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
  const strokeColor = tone === "light" ? "#FDFBF6" : "#174C37";

  return (
    <span className={cn("inline-flex items-center gap-1.5 sm:gap-2.5", className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="size-6 shrink-0 sm:size-8"
      >
        <path
          d="M5 14C5 22 9.5 27 16 27C22.5 27 27 22 27 14H5Z"
          fill="#D97745"
          fillOpacity="0.18"
          stroke="#D97745"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <ellipse
          cx="16"
          cy="14"
          rx="11"
          ry="2.6"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.8"
        />
        <path
          d="M9.5 13C10.8 6.5 21.2 6.5 22.5 13"
          stroke="#D97745"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M7.5 18.5C12.5 20.5 19.5 20.5 24.5 18.5"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-sm tracking-tight whitespace-nowrap sm:text-xl",
            textColor,
          )}
        >
          Ramgarh Tokrie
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
