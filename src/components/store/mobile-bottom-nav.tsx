"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, ShoppingBag, Sparkles, User } from "lucide-react";
import { useCartCount } from "@/components/store/cart-store";
import { cn } from "@/lib/utils";

const MOBILE_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Shop", icon: Sparkles },
  { href: "/cart", label: "Cart", icon: ShoppingBag, showCount: true },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account", label: "Account", icon: User },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();
  const { count } = useCartCount();

  return (
    <nav
      aria-label="Mobile navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] lg:hidden"
    >
      <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center gap-1 rounded-full border border-beige-300 bg-cream-50/95 p-1.5 shadow-[0_12px_32px_rgba(31,42,36,0.14)] backdrop-blur-md">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const badgeCount = "showCount" in item && item.showCount ? count : 0;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "bg-terracotta-600 text-cream-50 font-semibold shadow-xs"
                  : "text-ink-700 hover:bg-beige-200/70 hover:text-terracotta-700",
              )}
            >
              <span className="relative">
                <Icon className="size-4.5" aria-hidden="true" />
                {badgeCount > 0 ? (
                  <span
                    className={cn(
                      "absolute -top-1.5 -right-2.5 inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[9px] leading-4 font-bold tabular-nums",
                      active
                        ? "bg-cream-50 text-terracotta-700"
                        : "bg-terracotta-600 text-cream-50",
                    )}
                  >
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                ) : null}
              </span>
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
