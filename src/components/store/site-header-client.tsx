"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  Heart,
  Menu,
  ShoppingBag,
  User,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { useCartCount } from "@/components/store/cart-store";
import {
  LanguageToggle,
  useTokrieLocale,
} from "@/components/store/locale-provider";
import { SearchCommand } from "@/components/store/search-command";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { CategorySummary } from "@/server/services/catalog";

interface SiteHeaderClientProps {
  categories: CategorySummary[];
  userName: string | null;
  unreadNotifications?: number;
}

export function SiteHeaderClient({
  categories,
  userName,
  unreadNotifications = 0,
}: SiteHeaderClientProps) {
  const [condensed, setCondensed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const cartState = useCartCount();
  const { t } = useTokrieLocale();

  useEffect(() => {
    const onScroll = () => {
      setCondensed(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-beige-300 bg-cream-100/95 transition-all duration-150",
        condensed && "shadow-[var(--shadow-card)]",
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-3 transition-all duration-150 sm:gap-4 sm:px-6 lg:px-8",
          condensed ? "h-14" : "h-16",
        )}
      >
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 lg:hidden sm:size-11"
                aria-label="Open menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80">
              <SheetHeader>
                <SheetTitle>Browse Ramgarh की Tokrie</SheetTitle>
                <div className="pt-2">
                  <LanguageToggle />
                </div>
              </SheetHeader>
              <nav
                aria-label="Mobile drawer navigation"
                className="flex flex-col gap-1 p-4 text-sm font-medium"
              >
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  {t.nav.home}
                </Link>
                <Link
                  href="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  {t.nav.shop}
                </Link>
                <Link
                  href="/categories"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  {t.nav.categories}
                </Link>
                <Link
                  href="/search"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  Search
                </Link>
                <Link
                  href="/sellers"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  {t.nav.sellers}
                </Link>
                <Link
                  href="/sell-with-us"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  {t.nav.sellWithUs}
                </Link>
                <Link
                  href="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  {t.nav.wishlist}
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                >
                  {t.nav.about}
                </Link>
                {userName ? (
                  <>
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      My Account ({userName})
                    </Link>
                    <Link
                      href="/account/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      My Orders
                    </Link>
                    <Link
                      href="/account/notifications"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      Notifications{unreadNotifications > 0 ? ` (${unreadNotifications})` : ""}
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 font-semibold text-forest-700 hover:bg-beige-200"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      Create Account
                    </Link>
                    <Link
                      href="/#newsletter"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      Updates &amp; Newsletter
                    </Link>
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>

          <Link
            href="/"
            className="shrink-0 rounded-[var(--radius-sm)] py-1"
          >
            <Logo showTagline={!condensed} />
            <span className="sr-only"> — Home</span>
          </Link>
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-sm font-medium text-ink-900 lg:flex"
        >
          <Link href="/" className="transition-colors hover:text-forest-700">
            {t.nav.home}
          </Link>
          <Link
            href="/shop"
            className="transition-colors hover:text-forest-700"
          >
            {t.nav.shop}
          </Link>

          <Popover open={catOpen} onOpenChange={setCatOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-ink-900 transition-colors hover:text-forest-700"
              >
                <span>{t.nav.categories}</span>
                <ChevronDown className="size-4" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-[580px] border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card-hover)]"
            >
              <div className="mb-3 flex items-center justify-between border-b border-beige-300 pb-2">
                <p className="font-display text-base text-ink-900">
                  {t.nav.browseCategories}
                </p>
                <Link
                  href="/categories"
                  onClick={() => setCatOpen(false)}
                  className="text-xs font-semibold text-forest-700 hover:underline"
                >
                  {t.nav.allCategories}
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    onClick={() => setCatOpen(false)}
                    className="group rounded-[var(--radius-sm)] border border-transparent p-2 transition-colors hover:border-beige-300 hover:bg-beige-200/50"
                  >
                    <p className="font-medium text-ink-900 group-hover:text-forest-700">
                      {cat.name}
                    </p>
                    <p className="text-xs text-ink-600 tabular-nums">
                      {cat.productCount}{" "}
                      {cat.productCount === 1 ? "item" : "items"}
                    </p>
                  </Link>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          <Link
            href="/sellers"
            className="transition-colors hover:text-forest-700"
          >
            {t.nav.sellers}
          </Link>
          <Link
            href="/sell-with-us"
            className="transition-colors hover:text-forest-700"
          >
            {t.nav.sellWithUs}
          </Link>
          <Link
            href="/about"
            className="transition-colors hover:text-forest-700"
          >
            {t.nav.about}
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div className="hidden md:block">
            <LanguageToggle />
          </div>
          <SearchCommand />
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="inline-flex size-9 items-center justify-center rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 text-ink-900 transition-colors hover:bg-beige-200 sm:size-11"
          >
            <Heart className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/cart"
            className="relative inline-flex size-9 items-center justify-center rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 text-ink-900 transition-colors hover:bg-beige-200 sm:size-11"
          >
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span className="sr-only">Shopping cart (</span>
            {cartState.count > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-forest-700 px-1.5 py-0.5 text-[11px] leading-none font-bold text-cream-50 tabular-nums">
                {cartState.count > 99 ? "99+" : cartState.count}
              </span>
            ) : (
              <span className="sr-only">0</span>
            )}
            <span className="sr-only"> items)</span>
          </Link>
          {userName ? (
            <>
              <Link
                href="/account/notifications"
                className="relative hidden size-11 items-center justify-center rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 text-ink-900 transition-colors hover:bg-beige-200 sm:inline-flex"
              >
                <Bell className="size-4" aria-hidden="true" />
                <span className="sr-only">Notifications (</span>
                {unreadNotifications > 0 ? (
                  <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-terracotta-600 px-1.5 py-0.5 text-[11px] leading-none font-bold text-cream-50 tabular-nums">
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </span>
                ) : (
                  <span className="sr-only">0</span>
                )}
                <span className="sr-only"> unread)</span>
              </Link>
              <Link
                href="/account"
                className="hidden min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 px-3 text-sm font-medium text-ink-900 transition-colors hover:bg-beige-200 sm:inline-flex"
              >
                <User className="size-4 text-forest-700" aria-hidden="true" />
                <span className="sr-only">Account for </span>
                <span className="max-w-28 truncate">{userName}</span>
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden min-h-11 items-center rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 px-3.5 text-sm font-medium text-ink-900 transition-colors hover:bg-beige-200 sm:inline-flex"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
