import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  type DemoLoginAccount,
  LoginForm,
} from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/env";
import { getSession } from "@/server/auth/guards";
import { sanitizeNextPath } from "@/server/validators/account";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Tokrie Ramgarh customer account.",
};

const DEMO_LOGIN_ACCOUNTS: DemoLoginAccount[] = [
  {
    email: "superadmin@tokrie.local",
    label: "Super Admin",
    roleBadge: "Admin",
    description: "Full platform, RBAC & settings",
    redirectTo: "/admin",
    isStaff: true,
  },
  {
    email: "admin@tokrie.local",
    label: "Store Admin",
    roleBadge: "Admin",
    description: "Catalog, sellers, orders & content",
    redirectTo: "/admin",
    isStaff: true,
  },
  {
    email: "ops@tokrie.local",
    label: "Operations Manager",
    roleBadge: "Ops",
    description: "Orders, inventory & fulfillment",
    redirectTo: "/admin",
    isStaff: true,
  },
  {
    email: "customer1@tokrie.local",
    label: "Demo Customer One",
    roleBadge: "Buyer",
    description: "Saved Ramgarh address & orders",
    redirectTo: "/account",
    isStaff: false,
  },
  {
    email: "customer2@tokrie.local",
    label: "Demo Customer Two",
    roleBadge: "Buyer",
    description: "Second buyer account",
    redirectTo: "/account",
    isStaff: false,
  },
];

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

  const showDemoLogins =
    process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false" &&
    Boolean(env.SEED_ADMIN_PASSWORD);

  return (
    <LoginForm
      nextPath={nextPath}
      hasExplicitNext={hasExplicitNext}
      demoAccounts={showDemoLogins ? DEMO_LOGIN_ACCOUNTS : []}
      demoPassword={showDemoLogins ? env.SEED_ADMIN_PASSWORD : undefined}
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
