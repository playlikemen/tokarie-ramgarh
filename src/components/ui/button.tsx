import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-transparent font-medium whitespace-nowrap transition-colors duration-150 ease-out outline-none select-none focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger-600 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-forest-700 text-cream-50 hover:bg-forest-800 shadow-xs",
        primary:
          "bg-forest-700 text-cream-50 hover:bg-forest-800 shadow-xs",
        accent:
          "bg-terracotta-500 text-ink-900 font-semibold hover:bg-terracotta-600 hover:text-cream-50 shadow-xs",
        secondary:
          "bg-beige-200 border-beige-300 text-ink-900 hover:bg-beige-300",
        outline:
          "border-beige-300 bg-cream-50 text-ink-900 hover:bg-beige-200",
        ghost: "text-ink-900 hover:bg-beige-200",
        destructive:
          "bg-danger-600 text-cream-50 hover:bg-danger-600/90",
        link: "text-forest-700 underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "min-h-11 px-4 py-2 text-sm",
        md: "min-h-11 px-4 py-2 text-sm",
        sm: "min-h-9 rounded-[var(--radius-sm)] px-3 text-sm",
        xs: "h-7 rounded-[var(--radius-sm)] px-2.5 text-xs",
        lg: "min-h-12 px-6 py-2.5 text-base",
        icon: "size-11",
        "icon-sm": "size-9 rounded-[var(--radius-sm)]",
        "icon-xs": "size-7 rounded-[var(--radius-sm)]",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
