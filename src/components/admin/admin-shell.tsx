"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Boxes,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderTree,
  ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Tag,
  UserCheck,
  Users,
} from "lucide-react";
import { AdminGlobalSearch } from "@/components/admin/dashboard-charts";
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
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { Permission } from "@/server/rbac/permissions";

export type AdminBadgeKey =
  | "lowStock"
  | "pendingOrders"
  | "pendingSubmissions"
  | "pendingReviews"
  | "unreadInbox";

export type AdminNavBadges = Record<AdminBadgeKey, number>;

interface AdminNavItem {
  href: string;
  label: string;
  permission: Permission;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: AdminBadgeKey;
}

interface AdminNavGroup {
  key: string;
  label: string;
  items: AdminNavItem[];
}

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    key: "overview",
    label: "Overview",
    items: [
      {
        href: "/admin",
        label: "Dashboard",
        permission: "dashboard.view",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    key: "catalog",
    label: "Catalog",
    items: [
      {
        href: "/admin/products",
        label: "Products",
        permission: "products.read",
        icon: Package,
      },
      {
        href: "/admin/categories",
        label: "Categories",
        permission: "categories.write",
        icon: FolderTree,
      },
      {
        href: "/admin/inventory",
        label: "Inventory",
        permission: "inventory.read",
        icon: Boxes,
        badgeKey: "lowStock",
      },
    ],
  },
  {
    key: "sales",
    label: "Sales",
    items: [
      {
        href: "/admin/orders",
        label: "Orders",
        permission: "orders.read",
        icon: ShoppingBag,
        badgeKey: "pendingOrders",
      },
      {
        href: "/admin/coupons",
        label: "Coupons",
        permission: "coupons.write",
        icon: Tag,
      },
    ],
  },
  {
    key: "customers",
    label: "Customers",
    items: [
      {
        href: "/admin/customers",
        label: "Customers",
        permission: "customers.read",
        icon: Users,
      },
      {
        href: "/admin/reviews",
        label: "Reviews",
        permission: "reviews.moderate",
        icon: MessageSquare,
        badgeKey: "pendingReviews",
      },
      {
        href: "/admin/inbox",
        label: "Inbox & Subscribers",
        permission: "content.write",
        icon: Mail,
        badgeKey: "unreadInbox",
      },
    ],
  },
  {
    key: "marketplace",
    label: "Marketplace",
    items: [
      {
        href: "/admin/sellers",
        label: "Sellers",
        permission: "sellers.write",
        icon: Store,
      },
      {
        href: "/admin/submissions",
        label: "Submissions",
        permission: "sellers.write",
        icon: UserCheck,
        badgeKey: "pendingSubmissions",
      },
      {
        href: "/admin/localities",
        label: "Localities & PINs",
        permission: "localities.write",
        icon: MapPin,
      },
    ],
  },
  {
    key: "content",
    label: "Content",
    items: [
      {
        href: "/admin/content",
        label: "Content & Pages",
        permission: "content.write",
        icon: FileText,
      },
      {
        href: "/admin/banners",
        label: "Banners",
        permission: "content.write",
        icon: ImageIcon,
      },
    ],
  },
  {
    key: "settings",
    label: "Settings",
    items: [
      {
        href: "/admin/settings",
        label: "Settings",
        permission: "settings.write",
        icon: Settings,
      },
      {
        href: "/admin/users",
        label: "Staff",
        permission: "staff.manage",
        icon: Users,
      },
      {
        href: "/admin/roles",
        label: "Roles",
        permission: "roles.manage",
        icon: Shield,
      },
      {
        href: "/admin/audit-logs",
        label: "Audit Logs",
        permission: "audit.read",
        icon: ScrollText,
      },
    ],
  },
];

export interface SerializedStaffContext {
  userName: string;
  userEmail: string;
  roleName: string;
  permissions: Permission[];
}

function buildBreadcrumbSegments(pathname: string): Array<{
  label: string;
  href: string;
}> {
  const parts = pathname.split("/").filter(Boolean);
  const segs: Array<{ label: string; href: string }> = [];
  let acc = "";
  for (const part of parts) {
    acc += `/${part}`;
    const label =
      part === "admin"
        ? "Admin"
        : /^[0-9a-f-]{8,}$/i.test(part)
          ? "Detail"
          : part
              .split("-")
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(" ");
    segs.push({ label, href: acc });
  }
  return segs;
}

function AdminNavList({
  groups,
  pathname,
  collapsed,
  badges,
  onNavigate,
}: {
  groups: AdminNavGroup[];
  pathname: string;
  collapsed: boolean;
  badges: AdminNavBadges;
  onNavigate?: () => void;
}) {
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});

  function toggleGroup(key: string) {
    setClosedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-3 px-2.5 py-4">
      {groups.map((group) => {
        const isClosed = !collapsed && Boolean(closedGroups[group.key]);

        return (
          <div key={group.key} className="space-y-1">
            {!collapsed ? (
              <button
                type="button"
                onClick={() => toggleGroup(group.key)}
                className="flex w-full items-center justify-between px-2.5 py-1 text-[11px] font-semibold tracking-[0.06em] text-cream-100/60 uppercase hover:text-cream-50"
              >
                <span>{group.label}</span>
                {isClosed ? (
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                )}
              </button>
            ) : null}

            {!isClosed ? (
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      onClick={onNavigate}
                      className={cn(
                        "flex min-h-10 items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm font-medium transition-colors",
                        collapsed && "justify-center px-2",
                        active
                          ? "bg-forest-700 text-cream-50"
                          : "text-cream-100/80 hover:bg-forest-700/60 hover:text-cream-50",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        {!collapsed ? (
                          <span className="truncate">{item.label}</span>
                        ) : null}
                      </span>
                      {(() => {
                        const count = item.badgeKey ? badges[item.badgeKey] : 0;
                        if (collapsed || count <= 0) return null;
                        return (
                          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-terracotta-500 px-1.5 py-0.5 text-[11px] leading-none font-bold text-ink-900 tabular-nums">
                            {count > 99 ? "99+" : count}
                          </span>
                        );
                      })()}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

export function AdminShell({
  staff,
  lowStockBadgeCount = 0,
  badges,
  children,
}: {
  staff: SerializedStaffContext;
  lowStockBadgeCount?: number;
  badges?: Partial<AdminNavBadges>;
  children: React.ReactNode;
}) {
  const resolvedBadges: AdminNavBadges = {
    lowStock: badges?.lowStock ?? lowStockBadgeCount,
    pendingOrders: badges?.pendingOrders ?? 0,
    pendingSubmissions: badges?.pendingSubmissions ?? 0,
    pendingReviews: badges?.pendingReviews ?? 0,
    unreadInbox: badges?.unreadInbox ?? 0,
  };
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const permSet = new Set<Permission>(staff.permissions);
  const visibleGroups = ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => permSet.has(item.permission)),
  })).filter((group) => group.items.length > 0);

  const crumbs = buildBreadcrumbSegments(pathname);

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load drops cached signed-in pages
    window.location.assign("/login");
  }

  return (
    <div className="flex min-h-screen bg-cream-100">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col bg-forest-800 text-cream-100 transition-all duration-150 lg:flex",
          sidebarCollapsed ? "w-16" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-forest-700 px-3">
          {!sidebarCollapsed ? (
            <Link href="/admin" className="pl-1">
              <Logo tone="light" />
              <span className="sr-only"> Admin Dashboard</span>
            </Link>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="text-cream-100 hover:bg-forest-700 hover:text-cream-50"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <AdminNavList
            groups={visibleGroups}
            pathname={pathname}
            collapsed={sidebarCollapsed}
            badges={resolvedBadges}
          />
        </div>

        {!sidebarCollapsed ? (
          <div className="space-y-2 border-t border-forest-700 p-4 text-xs text-cream-100/80">
            <div>
              <p className="truncate font-semibold text-cream-50">
                {staff.userName}
              </p>
              <p className="truncate text-cream-100/70">{staff.roleName}</p>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="inline-flex w-full items-center gap-2 rounded-[var(--radius-sm)] border border-forest-700 px-2.5 py-1.5 text-xs font-medium text-cream-100 hover:bg-forest-700"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-beige-300 bg-cream-50 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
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
                    groups={visibleGroups}
                    pathname={pathname}
                    collapsed={false}
                    badges={resolvedBadges}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </div>
              </SheetContent>
            </Sheet>

            <nav aria-label="Admin breadcrumbs" className="hidden items-center gap-1.5 text-xs text-ink-600 md:flex">
              {crumbs.map((c, idx) => (
                <span key={c.href} className="inline-flex items-center gap-1.5">
                  {idx > 0 ? <span aria-hidden="true">/</span> : null}
                  {idx === crumbs.length - 1 ? (
                    <span className="font-semibold text-ink-900">{c.label}</span>
                  ) : (
                    <Link href={c.href} className="hover:text-forest-700 hover:underline">
                      {c.label}
                    </Link>
                  )}
                </span>
              ))}
            </nav>

            <Badge variant="outline" className="hidden xl:inline-flex">
              {staff.roleName}
            </Badge>
          </div>

          <div className="flex flex-1 items-center justify-end gap-3">
            <div className="hidden w-full max-w-sm md:block">
              <AdminGlobalSearch />
            </div>
            <Link
              href="/"
              className="shrink-0 text-sm font-medium text-forest-700 hover:underline underline-offset-4"
            >
              View storefront
            </Link>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
