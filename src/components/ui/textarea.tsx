import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-24 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2.5 text-base text-ink-900 transition-colors outline-none placeholder:text-ink-500 focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-beige-200/60 disabled:opacity-60 aria-invalid:border-danger-600 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
