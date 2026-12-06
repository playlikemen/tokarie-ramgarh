import Link from "next/link";
import {
  Grid2x2,
  Heart,
  Home,
  Package,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { TokriPattern } from "@/components/shared/tokri-pattern";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Header shell (data-wired AnnouncementBar + dynamic cart badge arrive in Phase 04) */}
      <header className="sticky top-0 z-40 border-b border-beige-300 bg-cream-100/95">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="shrink-0 rounded-[var(--radius-sm)] py-1"
            aria-label="Tokrie Ramghar home"
          >
            <Logo showTagline />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium text-ink-900 lg:flex"
          >
            <Link href="/" className="transition-colors hover:text-forest-700">
              Home
            </Link>
            <Link
              href="/shop"
              className="transition-colors hover:text-forest-700"
            >
              Shop
            </Link>
            <Link
              href="/categories"
              className="transition-colors hover:text-forest-700"
            >
              Categories
            </Link>
            <Link
              href="/sellers"
              className="transition-colors hover:text-forest-700"
            >
              Local Sellers
            </Link>
            <Link
              href="/about"
              className="transition-colors hover:text-forest-700"
            >
              About Us
            </Link>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/search"
              aria-label="Search products"
              className="inline-flex size-11 items-center justify-center rounded-[var(--radius-md)] text-ink-900 transition-colors hover:bg-beige-200"
            >
              <Search className="size-5" aria-hidden="true" />
            </Link>
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="hidden size-11 items-center justify-center rounded-[var(--radius-md)] text-ink-900 transition-colors hover:bg-beige-200 sm:inline-flex"
            >
              <Heart className="size-5" aria-hidden="true" />
            </Link>
            <Link
              href="/account"
              aria-label="Account"
              className="hidden size-11 items-center justify-center rounded-[var(--radius-md)] text-ink-900 transition-colors hover:bg-beige-200 sm:inline-flex"
            >
              <User className="size-5" aria-hidden="true" />
            </Link>
            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 px-3 text-sm font-medium text-ink-900 transition-colors hover:bg-beige-200"
            >
              <ShoppingBag className="size-4 text-forest-700" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 pb-20 lg:pb-0">
        {children}
      </main>

      <footer className="mt-16 bg-forest-900 text-cream-100">
        <TokriPattern className="text-forest-800" />
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <Logo tone="light" showTagline />
            <p className="mt-4 max-w-md text-sm text-cream-100/80">
              Ramgarh&apos;s digital marketplace connecting local producers,
              artisans, farmers, and small businesses with customers across the
              district and beyond.
            </p>
          </div>
          <div>
            <h2 className="font-sans text-xs font-semibold tracking-[0.06em] text-cream-100/70 uppercase">
              Marketplace
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/shop" className="hover:underline underline-offset-4">
                  Explore Products
                </Link>
              </li>
              <li>
                <Link
                  href="/categories"
                  className="hover:underline underline-offset-4"
                >
                  Categories
                </Link>
              </li>
              <li>
                <Link
                  href="/sellers"
                  className="hover:underline underline-offset-4"
                >
                  Local Sellers
                </Link>
              </li>
              <li>
                <Link
                  href="/sell-with-us"
                  className="hover:underline underline-offset-4"
                >
                  Sell on Tokrie
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="font-sans text-xs font-semibold tracking-[0.06em] text-cream-100/70 uppercase">
              Information
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/about"
                  className="hover:underline underline-offset-4"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:underline underline-offset-4">
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/shipping-policy"
                  className="hover:underline underline-offset-4"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/return-policy"
                  className="hover:underline underline-offset-4"
                >
                  Return Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:underline underline-offset-4"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-forest-800">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-5 text-xs text-cream-100/70 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>© {new Date().getFullYear()} Tokrie Ramghar. Ramgarh district, Jharkhand.</p>
            <div className="flex gap-4">
              <Link href="/privacy" className="hover:text-cream-50">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-cream-50">
                Terms
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-beige-300 bg-cream-50 lg:hidden"
      >
        <Link
          href="/"
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-600 hover:text-forest-700"
        >
          <Home className="size-5" aria-hidden="true" />
          <span>Home</span>
        </Link>
        <Link
          href="/categories"
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-600 hover:text-forest-700"
        >
          <Grid2x2 className="size-5" aria-hidden="true" />
          <span>Categories</span>
        </Link>
        <Link
          href="/wishlist"
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-600 hover:text-forest-700"
        >
          <Heart className="size-5" aria-hidden="true" />
          <span>Wishlist</span>
        </Link>
        <Link
          href="/account/orders"
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-600 hover:text-forest-700"
        >
          <Package className="size-5" aria-hidden="true" />
          <span>Orders</span>
        </Link>
        <Link
          href="/account"
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-600 hover:text-forest-700"
        >
          <User className="size-5" aria-hidden="true" />
          <span>Account</span>
        </Link>
      </nav>
    </div>
  );
}
