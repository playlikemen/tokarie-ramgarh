import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/server/auth/guards";
import { features } from "@/server/config";
import { sanitizeNextPath } from "@/server/validators/account";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Register for a Ramgarh की Tokrie customer account.",
};

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [sp, session] = await Promise.all([searchParams, getSession()]);
  const rawNext = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const nextPath = sanitizeNextPath(rawNext, "/account");

  if (session) {
    redirect(nextPath);
  }

  return (
    <RegisterForm
      nextPath={nextPath}
      googleOAuthEnabled={features.googleOAuth}
      microsoftOAuthEnabled={features.microsoftOAuth}
    />
  );
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      }
    >
      <RegisterContent searchParams={searchParams} />
    </Suspense>
  );
}
