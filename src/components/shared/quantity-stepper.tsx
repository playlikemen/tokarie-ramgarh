"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  onChange: (nextValue: number) => void;
  label?: string;
  className?: string;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 20,
  disabled = false,
  onChange,
  label = "Quantity",
  className,
}: QuantityStepperProps) {
  const canDecrement = !disabled && value > min;
  const canIncrement = !disabled && value < max;

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-[var(--radius-md)] border border-beige-300 bg-cream-50",
        className,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canDecrement}
        aria-label={`Decrease ${label.toLowerCase()}`}
        onClick={() => canDecrement && onChange(value - 1)}
        className="rounded-r-none border-r border-beige-300"
      >
        <Minus className="size-4" aria-hidden="true" />
      </Button>
      <span
        aria-live="polite"
        className="min-w-10 px-2 text-center text-sm font-semibold text-ink-900 tabular-nums"
      >
        {value}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canIncrement}
        aria-label={`Increase ${label.toLowerCase()}`}
        onClick={() => canIncrement && onChange(value + 1)}
        className="rounded-l-none border-l border-beige-300"
      >
        <Plus className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
