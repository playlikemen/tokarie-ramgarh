import { cn } from "@/lib/utils";

interface TokriPatternProps {
  className?: string;
}

/**
 * Subtle woven-basket line motif for editorial bands (use at most once per page).
 */
export function TokriPattern({ className }: TokriPatternProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none h-6 w-full text-beige-300", className)}
      preserveAspectRatio="none"
      viewBox="0 0 1200 24"
      fill="none"
    >
      <pattern
        id="tokri-weave-pattern"
        width="48"
        height="24"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M0 12 Q12 4 24 12 T48 12"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M0 20 Q12 12 24 20 T48 20"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
      </pattern>
      <rect width="1200" height="24" fill="url(#tokri-weave-pattern)" />
    </svg>
  );
}
