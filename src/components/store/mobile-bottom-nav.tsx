"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ShoppingBag, Store, User } from "lucide-react";
import { useCartCount } from "@/components/store/cart-store";
import { cn } from "@/lib/utils";

const MOBILE_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/categories", label: "Categories", icon: LayoutGrid },
  { href: "/shop", label: "Shop", icon: Store },
  { href: "/cart", label: "Cart", icon: ShoppingBag, showCount: true },
  { href: "/account", label: "Account", icon: User },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();
  const { count } = useCartCount();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-beige-300 bg-cream-50/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(11,42,30,0.08)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-stretch">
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
                "relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-transform duration-100 active:scale-95",
                active
                  ? "font-semibold text-terracotta-700"
                  : "text-ink-600 hover:text-forest-700",
              )}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-b-full bg-terracotta-600"
                />
              ) : null}
              <span className="relative">
                <Icon
                  className={cn("size-5", active && "stroke-[2.25]")}
                  aria-hidden="true"
                />
                {badgeCount > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-4 items-center justify-center rounded-full bg-terracotta-600 px-1 text-[9px] leading-4 font-bold text-cream-50 tabular-nums">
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
