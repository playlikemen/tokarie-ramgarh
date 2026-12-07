import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForms } from "@/components/account/profile-forms";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUserPage } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Profile & Security",
  description: "Update your personal details and password.",
};

async function ProfileContent() {
  const user = await requireUserPage("/account/profile");

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "My Account", href: "/account" },
          { label: "Profile & Security" },
        ]}
      />

      <div className="border-b border-beige-300 pb-5">
        <p className="text-eyebrow text-terracotta-600">Account Settings</p>
        <h1 className="text-h1 text-ink-900">Profile &amp; Security</h1>
      </div>

      <ProfileForms
        initialName={user.name}
        email={user.email}
        initialPhone={user.phone ?? ""}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-1/2" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
