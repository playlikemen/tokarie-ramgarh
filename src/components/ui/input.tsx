import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-h-11 w-full min-w-0 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-ink-900 placeholder:text-ink-500 focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-beige-200/60 disabled:opacity-60 aria-invalid:border-danger-600 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
