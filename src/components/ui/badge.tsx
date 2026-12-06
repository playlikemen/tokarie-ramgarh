import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[var(--radius-sm)] border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-forest-700 text-cream-50",
        secondary: "bg-beige-200 text-ink-900 border-beige-300",
        accent: "bg-terracotta-100 text-terracotta-600 border-terracotta-500/30",
        success: "bg-forest-100 text-forest-800 border-forest-500/25",
        warning: "bg-warning-100 text-warning-600 border-warning-600/25",
        danger: "bg-danger-100 text-danger-600 border-danger-600/25",
        destructive: "bg-danger-100 text-danger-600 border-danger-600/25",
        info: "bg-info-100 text-info-600 border-info-600/25",
        outline: "border-beige-300 bg-cream-50 text-ink-900",
        demo: "border-beige-300 bg-beige-200 text-ink-600",
        verified: "bg-forest-100 text-forest-800 border-forest-500/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean };

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
