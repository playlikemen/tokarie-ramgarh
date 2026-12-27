import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/server/auth/guards";
import { features } from "@/server/config";
import { sanitizeNextPath } from "@/server/validators/account";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Ramgarh की Tokrie customer account.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [sp, session] = await Promise.all([searchParams, getSession()]);
  const rawNext = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const nextPath = sanitizeNextPath(rawNext, "/account");
  const hasExplicitNext = Boolean(
    typeof rawNext === "string" && rawNext.trim() !== "",
  );

  if (session) {
    redirect(nextPath);
  }

  return (
    <LoginForm
      nextPath={nextPath}
      hasExplicitNext={hasExplicitNext}
      googleOAuthEnabled={features.googleOAuth}
      microsoftOAuthEnabled={features.microsoftOAuth}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
