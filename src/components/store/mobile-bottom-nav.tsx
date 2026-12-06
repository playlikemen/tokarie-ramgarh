"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2x2, Home, Sparkles, Store, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

const MOBILE_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/#categories", label: "Categories", icon: Grid2x2 },
  { href: "/#featured", label: "Featured", icon: Sparkles },
  { href: "/#sellers-spotlight", label: "Sellers", icon: Store },
  { href: "/#newsletter", label: "Updates", icon: Mail },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-beige-300 bg-cream-50 lg:hidden"
    >
      {MOBILE_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/" && pathname === "/";
        return (
          <Link
            key={item.label}
            href={item.href}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
              active
                ? "text-forest-700 font-semibold"
                : "text-ink-600 hover:text-forest-700",
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
