import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Skeleton } from "@/components/ui/skeleton";
import { features } from "@/server/config";
import { getStoreSettings } from "@/server/services/settings";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request a password reset link for your Ramgarh की Tokrie account.",
};

async function ForgotPasswordContent() {
  const store = await getStoreSettings();

  return (
    <ForgotPasswordForm
      emailEnabled={features.email}
      supportEmail={store.supportEmail}
    />
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
