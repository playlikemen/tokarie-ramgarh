"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-forest-700" />,
        info: <InfoIcon className="size-4 text-info-600" />,
        warning: <TriangleAlertIcon className="size-4 text-warning-600" />,
        error: <OctagonXIcon className="size-4 text-danger-600" />,
        loading: <Loader2Icon className="size-4 animate-spin text-forest-700" />,
      }}
      style={
        {
          "--normal-bg": "var(--color-cream-50)",
          "--normal-text": "var(--color-ink-900)",
          "--normal-border": "var(--color-beige-300)",
          "--border-radius": "var(--radius-md)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
