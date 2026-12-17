"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  Heart,
  Menu,
  Package,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  User,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { useCartCount } from "@/components/store/cart-store";
import { HeaderPincodeBar } from "@/components/store/header-pincode-bar";
import {
  LanguageToggle,
  useTokrieLocale,
} from "@/components/store/locale-provider";
import { SearchCommand } from "@/components/store/search-command";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  store?: {
    name?: string;
    tagline?: string;
    logoUrl?: string | null;
  };
}

function ActiveNavLinkInner({
  href,
  className,
  activeClassName,
  children,
}: {
  href: string;
  className: string;
  activeClassName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} className={cn(className, active && activeClassName)}>
      {children}
    </Link>
  );
}

function NavLink({
  href,
  className,
  activeClassName = "font-semibold text-forest-700",
  children,
}: {
  href: string;
  className: string;
  activeClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <Link href={href} className={className}>
          {children}
        </Link>
      }
    >
      <ActiveNavLinkInner
        href={href}
        className={className}
        activeClassName={activeClassName}
      >
        {children}
      </ActiveNavLinkInner>
    </Suspense>
  );
}

export function SiteHeaderClient({
  categories,
  userName,
  unreadNotifications = 0,
  store,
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

  const firstName = userName ? userName.trim().split(/\s+/)[0] : null;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-beige-300 bg-cream-100/98 backdrop-blur-md transition-all duration-150",
        condensed && "shadow-[var(--shadow-card)]",
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-3 transition-all duration-150 sm:gap-3 sm:px-6 lg:px-8",
          condensed ? "h-13 lg:h-14" : "h-14 lg:h-16",
        )}
      >
        {/* Left: mobile drawer trigger + clean wordmark */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10 rounded-full lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{store?.name || "Ramgarh की Tokrie"}</SheetTitle>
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

                <div className="my-2 border-t border-beige-300" />

                {userName ? (
                  <>
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      {t.nav.account} ({firstName})
                    </Link>
                    <Link
                      href="/account/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      {t.nav.orders}
                    </Link>
                    <Link
                      href="/account/notifications"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      {t.nav.notifications}
                      {unreadNotifications > 0 ? ` (${unreadNotifications})` : ""}
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 font-semibold text-forest-700 hover:bg-beige-200"
                    >
                      {t.nav.signIn}
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-[var(--radius-sm)] px-3 py-2.5 text-ink-900 hover:bg-beige-200"
                    >
                      {t.nav.createAccount}
                    </Link>
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>

          <Link href="/" className="shrink-0 rounded-[var(--radius-sm)] py-1">
            <Logo
              showTagline={false}
              name={store?.name}
              tagline={store?.tagline}
              logoUrl={store?.logoUrl}
            />
            <span className="sr-only"> — Home</span>
          </Link>
        </div>

        {/* Center: spacious 4-item primary navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-sm font-medium text-ink-800 lg:flex xl:gap-7"
        >
          <NavLink
            href="/shop"
            className="whitespace-nowrap transition-colors hover:text-forest-700"
          >
            {t.nav.shop}
          </NavLink>

          <Popover open={catOpen} onOpenChange={setCatOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-sm font-medium text-ink-800 transition-colors hover:text-forest-700"
              >
                <span>{t.nav.categories}</span>
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-[540px] border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card-hover)]"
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
              <div className="grid grid-cols-2 gap-2.5">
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

          <NavLink
            href="/sellers"
            className="whitespace-nowrap transition-colors hover:text-forest-700"
          >
            {t.nav.sellers}
          </NavLink>

          <NavLink
            href="/about"
            className="whitespace-nowrap transition-colors hover:text-forest-700"
          >
            {t.nav.about}
          </NavLink>
        </nav>

        {/* Right: clean, unboxed utility icons + single Account/Sign-in action */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div className="inline-flex">
            <LanguageToggle variant="compact" />
          </div>

          <SearchCommand triggerClassName="hidden size-10 rounded-full text-ink-800 hover:bg-beige-200/80 hover:text-forest-700 lg:inline-flex xl:w-auto xl:gap-2 xl:px-3" />

          <Link
            href="/wishlist"
            aria-label="Wishlist"
            title="Wishlist"
            className="hidden size-10 items-center justify-center rounded-full text-ink-800 transition-colors hover:bg-beige-200/80 hover:text-forest-700 sm:inline-flex"
          >
            <Heart className="size-4" aria-hidden="true" />
          </Link>

          <Link
            href="/cart"
            title="Shopping cart"
            className="relative inline-flex size-10 items-center justify-center rounded-full text-ink-800 transition-colors hover:bg-beige-200/80 hover:text-forest-700"
          >
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span className="sr-only">Shopping cart (</span>
            {cartState.count > 0 ? (
              <span className="absolute top-0.5 right-0.5 inline-flex min-w-4.5 items-center justify-center rounded-full bg-forest-700 px-1 py-0.5 text-[10px] leading-none font-bold text-cream-50 tabular-nums">
                {cartState.count > 99 ? "99+" : cartState.count}
              </span>
            ) : (
              <span className="sr-only">0</span>
            )}
            <span className="sr-only"> items)</span>
          </Link>

          {userName ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Account menu for ${userName}`}
                  className="relative hidden h-9 cursor-pointer items-center gap-1.5 rounded-full border border-beige-300 bg-cream-50 px-3 text-sm font-medium text-ink-900 transition-colors hover:bg-beige-200 sm:inline-flex"
                >
                  <User className="size-4 text-forest-700" aria-hidden="true" />
                  <span className="max-w-24 truncate">{firstName}</span>
                  <ChevronDown className="size-3.5 text-ink-500" aria-hidden="true" />
                  {unreadNotifications > 0 ? (
                    <span
                      aria-label={`${unreadNotifications} unread notifications`}
                      className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-terracotta-600 ring-2 ring-cream-100"
                    />
                  ) : null}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate text-xs text-ink-600">
                  {userName}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/account">
                    <User className="size-4 text-forest-700" aria-hidden="true" />
                    <span>{t.nav.account}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/account/orders">
                    <Package className="size-4 text-forest-700" aria-hidden="true" />
                    <span>{t.nav.orders}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    href="/account/notifications"
                    className="flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Bell className="size-4 text-forest-700" aria-hidden="true" />
                      <span>{t.nav.notifications}</span>
                    </span>
                    {unreadNotifications > 0 ? (
                      <span className="rounded-full bg-terracotta-600 px-1.5 py-0.5 text-[10px] leading-none font-bold text-cream-50 tabular-nums">
                        {unreadNotifications > 99 ? "99+" : unreadNotifications}
                      </span>
                    ) : null}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/wishlist">
                    <Heart className="size-4 text-terracotta-600" aria-hidden="true" />
                    <span>{t.nav.wishlist}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/sell-with-us">
                    <Store className="size-4 text-forest-700" aria-hidden="true" />
                    <span>{t.nav.sellWithUs}</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              href="/login"
              className="hidden h-9 items-center rounded-full bg-forest-700 px-4 text-sm font-medium whitespace-nowrap text-cream-50 transition-colors hover:bg-forest-800 sm:inline-flex"
            >
              {t.nav.signIn}
            </Link>
          )}
        </div>
      </div>

      {/* Flipkart-style sticky mobile search bar + Ramgarh delivery location strip */}
      <div className="border-t border-beige-200/90 bg-cream-100/98 px-3 pt-2 pb-2 lg:hidden">
        <div className="mx-auto flex max-w-[1280px] items-center gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("tokrie:open-search"))}
            aria-label="Search for products, categories, or sellers"
            className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-beige-300 bg-cream-50 px-3.5 text-left text-sm text-ink-500 shadow-2xs transition-colors active:bg-beige-200/60"
          >
            <Search
              className="size-4 shrink-0 text-forest-700"
              aria-hidden="true"
            />
            <span className="truncate">
              Search honey, bamboo craft, pickles...
            </span>
          </button>
          <Link
            href="/shop"
            aria-label="Filter and browse all products"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-beige-300 bg-cream-50 text-ink-800 shadow-2xs transition-colors hover:bg-beige-200"
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mx-auto mt-1.5 max-w-[1280px] px-0.5">
          <HeaderPincodeBar />
        </div>
      </div>
    </header>
  );
}
