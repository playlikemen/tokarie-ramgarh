import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your Ramgarh की Tokrie customer account.",
};

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
}) {
  const sp = await searchParams;
  const rawToken = Array.isArray(sp.token) ? sp.token[0] : sp.token;
  const rawError = Array.isArray(sp.error) ? sp.error[0] : sp.error;

  const token = rawToken && rawToken.trim() !== "" ? rawToken.trim() : null;
  const tokenError = rawError && rawError.trim() !== "" ? rawError.trim() : null;

  return <ResetPasswordForm token={token} tokenError={tokenError} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      }
    >
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}
