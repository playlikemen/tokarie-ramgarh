import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";

async function AdminGuarded({ children }: { children: React.ReactNode }) {
  const ctx = await requireStaffPage();

  return (
    <AdminShell
      staff={{
        userName: ctx.user.name,
        userEmail: ctx.user.email,
        roleName: ctx.role.name,
        permissions: Array.from(ctx.permissions),
      }}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cream-100 p-8">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="mt-6 h-96 w-full" />
        </div>
      }
    >
      <AdminGuarded>{children}</AdminGuarded>
    </Suspense>
  );
}
