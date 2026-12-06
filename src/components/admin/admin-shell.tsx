"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Boxes,
  FileText,
  FolderTree,
  ImageIcon,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Tag,
  UserCheck,
  Users,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Permission } from "@/server/rbac/permissions";

interface AdminNavItem {
  href: string;
  label: string;
  permission: Permission;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", permission: "dashboard.view", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", permission: "orders.read", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", permission: "products.read", icon: Package },
  { href: "/admin/categories", label: "Categories", permission: "categories.write", icon: FolderTree },
  { href: "/admin/inventory", label: "Inventory", permission: "inventory.read", icon: Boxes },
  { href: "/admin/customers", label: "Customers", permission: "customers.read", icon: Users },
  { href: "/admin/coupons", label: "Coupons", permission: "coupons.write", icon: Tag },
  { href: "/admin/reviews", label: "Reviews", permission: "reviews.moderate", icon: MessageSquare },
  { href: "/admin/sellers", label: "Sellers", permission: "sellers.write", icon: Store },
  { href: "/admin/submissions", label: "Submissions", permission: "sellers.write", icon: UserCheck },
  { href: "/admin/localities", label: "Localities & PINs", permission: "localities.write", icon: MapPin },
  { href: "/admin/banners", label: "Banners", permission: "content.write", icon: ImageIcon },
  { href: "/admin/content", label: "Content & Pages", permission: "content.write", icon: FileText },
  { href: "/admin/users", label: "Staff", permission: "staff.manage", icon: Users },
  { href: "/admin/roles", label: "Roles", permission: "roles.manage", icon: Shield },
  { href: "/admin/settings", label: "Settings", permission: "settings.write", icon: Settings },
  { href: "/admin/audit-logs", label: "Audit Logs", permission: "audit.read", icon: ScrollText },
];

export interface SerializedStaffContext {
  userName: string;
  userEmail: string;
  roleName: string;
  permissions: Permission[];
}

function AdminNavList({
  items,
  pathname,
  onNavigate,
}: {
  items: AdminNavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1 px-3 py-4">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex min-h-10 items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-forest-700 text-cream-50"
                : "text-cream-100/80 hover:bg-forest-700/60 hover:text-cream-50",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({
  staff,
  children,
}: {
  staff: SerializedStaffContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const permSet = new Set<Permission>(staff.permissions);
  const visibleItems = ADMIN_NAV_ITEMS.filter((item) =>
    permSet.has(item.permission),
  );

  return (
    <div className="flex min-h-screen bg-cream-100">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-forest-800 text-cream-100 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-forest-700 px-5">
          <Link href="/admin" aria-label="Tokrie Admin Dashboard">
            <Logo tone="light" />
          </Link>
          <Badge variant="accent" className="text-[11px]">
            Admin
          </Badge>
        </div>
        <div className="flex-1 overflow-y-auto">
          <AdminNavList items={visibleItems} pathname={pathname} />
        </div>
        <div className="border-t border-forest-700 p-4 text-xs text-cream-100/80">
          <p className="truncate font-semibold text-cream-50">
            {staff.userName}
          </p>
          <p className="truncate text-cream-100/70">{staff.roleName}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-beige-300 bg-cream-50 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open admin menu"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-72 border-forest-700 bg-forest-800 p-0 text-cream-100"
              >
                <SheetHeader className="border-forest-700 px-5 py-4">
                  <SheetTitle className="text-cream-50">
                    Tokrie Admin
                  </SheetTitle>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto">
                  <AdminNavList
                    items={visibleItems}
                    pathname={pathname}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </div>
              </SheetContent>
            </Sheet>
            <span className="text-sm font-medium text-ink-600">
              {staff.roleName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm font-medium text-forest-700 hover:underline underline-offset-4"
            >
              View storefront
            </Link>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
