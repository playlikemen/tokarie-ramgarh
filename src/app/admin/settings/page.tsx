import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsManager } from "@/components/admin/modules/settings-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { getAdminSettings } from "@/server/services/admin-settings";

export const metadata: Metadata = {
  title: "Admin — Settings",
};

async function SettingsContent() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "settings.write")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "settings.write" permission.`}
      />
    );
  }

  const settings = await getAdminSettings();

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Settings" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Store Settings & Integrations</h1>
        <p className="text-sm text-ink-600">
          Configure store details, shipping and COD thresholds, social links, and
          inspect configured integrations.
        </p>
      </header>

      <SettingsManager
        store={settings.store}
        social={settings.social}
        delivery={settings.delivery}
        integrations={settings.integrations}
        hasReplaceBeforeLaunchWarning={settings.hasReplaceBeforeLaunchWarning}
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
