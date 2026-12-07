import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentManager } from "@/components/admin/modules/content-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { getAdminContentOverview } from "@/server/services/admin-content";

export const metadata: Metadata = {
  title: "Admin — Content & Homepage",
};

async function ContentAdminInner() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "content.write")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "content.write" permission.`}
      />
    );
  }

  const overview = await getAdminContentOverview();

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Content & Pages" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Content & Homepage Editor</h1>
        <p className="text-sm text-ink-600">
          Edit storefront hero copy, section order, announcement bar, markdown
          pages, seasonal collections, and testimonials.
        </p>
      </header>

      <ContentManager overview={overview} />
    </div>
  );
}

export default function AdminContentPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <ContentAdminInner />
    </Suspense>
  );
}
