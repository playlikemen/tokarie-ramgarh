import Link from "next/link";
import { Suspense } from "react";
import {
  Bell,
  Heart,
  MapPin,
  Package,
  User,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUserPage } from "@/server/auth/guards";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview", icon: User },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Saved Addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/account/profile", label: "Profile & Security", icon: User },
] as const;

async function AccountGuarded({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage("/account");

  return (
    <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[240px_1fr] lg:px-8">
      <aside className="space-y-4">
        <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
          <p className="text-xs font-semibold tracking-[0.04em] text-ink-500 uppercase">
            Signed in as
          </p>
          <p className="mt-1 truncate font-semibold text-ink-900">{user.name}</p>
          <p className="truncate text-xs text-ink-600">{user.email}</p>
        </div>

        <nav
          aria-label="Account navigation"
          className="flex flex-wrap gap-1.5 lg:flex-col"
        >
          {ACCOUNT_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center gap-2.5 rounded-[var(--radius-md)] border border-transparent px-3 py-2 text-sm font-medium text-ink-900 transition-colors hover:border-beige-300 hover:bg-cream-50"
              >
                <Icon className="size-4 text-forest-700" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <main id="main-content" className="min-w-0">
        {children}
      </main>
    </div>
  );
}

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-cream-100">
      <header className="border-b border-beige-300 bg-cream-50">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/">
            <Logo />
            <span className="sr-only"> — Home</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link
              href="/shop"
              className="text-ink-900 hover:text-forest-700"
            >
              Shop
            </Link>
            <Link
              href="/cart"
              className="text-ink-900 hover:text-forest-700"
            >
              Cart
            </Link>
          </div>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
            <Skeleton className="h-64 w-full" />
          </div>
        }
      >
        <AccountGuarded>{children}</AccountGuarded>
      </Suspense>
    </div>
  );
}
