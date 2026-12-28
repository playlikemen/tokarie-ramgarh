"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, ShieldCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Field } from "@/components/shared/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { loginSchema, sanitizeNextPath } from "@/server/validators/account";

export interface DemoLoginAccount {
  email: string;
  label: string;
  roleBadge: string;
  description: string;
  redirectTo: string;
  isStaff: boolean;
}

interface LoginFormProps {
  nextPath: string;
  hasExplicitNext?: boolean;
  googleOAuthEnabled?: boolean;
  microsoftOAuthEnabled?: boolean;
  demoAccounts?: DemoLoginAccount[];
  demoPassword?: string;
}

function mapSignInError(err: {
  status?: number;
  code?: string;
  message?: string;
}): string {
  if (err.status === 429 || err.code === "TOO_MANY_REQUESTS") {
    return "Too many sign-in attempts. Please wait a minute and try again.";
  }
  if (
    err.status === 401 ||
    err.code === "INVALID_EMAIL_OR_PASSWORD" ||
    err.code === "INVALID_PASSWORD"
  ) {
    return "Invalid email or password. Please check your details and try again.";
  }
  if (err.code === "USER_NOT_FOUND") {
    return "Invalid email or password.";
  }
  return err.message ?? "Unable to sign in right now. Please try again.";
}

export function LoginForm({
  nextPath,
  hasExplicitNext = false,
  googleOAuthEnabled = false,
  microsoftOAuthEnabled = false,
  demoAccounts = [],
  demoPassword,
}: LoginFormProps) {
  const safeNext = sanitizeNextPath(nextPath, "/account");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeDemoEmail, setActiveDemoEmail] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function signInWithCredentials(
    targetEmail: string,
    targetPassword: string,
    redirectTarget: string,
  ) {
    setFormError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: targetEmail,
        password: targetPassword,
      });

      if (result.error) {
        const msg = mapSignInError(result.error);
        setFormError(msg);
        toast.error(msg);
        setSubmitting(false);
        setActiveDemoEmail(null);
        return;
      }

      toast.success("Signed in successfully.");
      // Full load: the client router cache may still hold the signed-out
      // redirect for protected pages (staleTimes.dynamic).
      window.location.assign(redirectTarget);
    } catch {
      const msg = "Network error while signing in. Please try again.";
      setFormError(msg);
      toast.error(msg);
      setSubmitting(false);
      setActiveDemoEmail(null);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      setFieldErrors(flattened.fieldErrors);
      setFormError(flattened.formErrors[0] ?? "Please check your email and password.");
      return;
    }

    await signInWithCredentials(parsed.data.email, parsed.data.password, safeNext);
  }

  async function handleDemoSignIn(account: DemoLoginAccount) {
    if (!demoPassword || submitting) return;
    setEmail(account.email);
    setPassword(demoPassword);
    setActiveDemoEmail(account.email);
    const target = hasExplicitNext ? safeNext : account.redirectTo;
    await signInWithCredentials(account.email, demoPassword, target);
  }

  const registerHref =
    safeNext !== "/account"
      ? `/register?next=${encodeURIComponent(safeNext)}`
      : "/register";

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-eyebrow text-terracotta-600">Customer Account</p>
        <h2 className="text-h2 text-ink-900">Sign in</h2>
        <p className="text-sm text-ink-600">
          Access your orders, saved addresses, and wishlist.
        </p>
      </div>

      {formError ? (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100 px-3.5 py-2.5 text-sm text-danger-600"
        >
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field
          id="login-email"
          label="Email address"
          error={fieldErrors.email?.[0]}
          required
        >
          <Input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </Field>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="text-sm font-medium text-ink-900"
            >
              <span>Password</span>
              <span className="ml-0.5 text-danger-600" aria-hidden="true">
                *
              </span>
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-forest-700 hover:underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={fieldErrors.password?.[0] ? true : undefined}
              aria-describedby={
                fieldErrors.password?.[0] ? "login-password-error" : undefined
              }
              className="pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-600 transition-colors hover:bg-beige-200 hover:text-ink-900"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password?.[0] ? (
            <p
              id="login-password-error"
              role="alert"
              aria-live="polite"
              className="text-xs font-medium text-danger-600"
            >
              {fieldErrors.password[0]}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="w-full"
        >
          Sign in
        </Button>
      </form>

      <div className="space-y-3">
        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-beige-300" />
          <span className="px-3 text-xs font-medium text-ink-500">or sign in with</span>
          <div className="flex-1 border-t border-beige-300" />
        </div>
        <OAuthButtons
          callbackURL={safeNext}
          googleEnabled={googleOAuthEnabled}
          microsoftEnabled={microsoftOAuthEnabled}
        />
      </div>

      <p className="border-t border-beige-300 pt-4 text-center text-sm text-ink-600">
        New to Ramgarh की Tokrie?{" "}
        <Link
          href={registerHref}
          className="font-semibold text-forest-700 hover:underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>

      {demoAccounts.length > 0 && demoPassword ? (
        <div className="space-y-3 border-t border-beige-300 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink-900">
              Quick Demo Sign-In (Seeded Accounts)
            </h3>
            <Badge variant="demo">Demo Roles</Badge>
          </div>
          <p className="text-xs text-ink-600">
            Click any role below to sign in immediately for testing or walkthroughs.
          </p>
          <div className="grid gap-2">
            {demoAccounts.map((acc) => {
              const isActive = activeDemoEmail === acc.email;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDemoSignIn(acc)}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3.5 py-2.5 text-left transition-colors hover:border-forest-700 hover:bg-forest-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {acc.isStaff ? (
                        <ShieldCheck className="size-3.5 shrink-0 text-forest-700" aria-hidden="true" />
                      ) : (
                        <UserCheck className="size-3.5 shrink-0 text-terracotta-600" aria-hidden="true" />
                      )}
                      <span className="text-sm font-semibold text-ink-900">
                        {acc.label}
                      </span>
                    </div>
                    <p className="truncate text-xs text-ink-600">
                      {acc.email} · {acc.description}
                    </p>
                  </div>
                  <Badge variant={acc.isStaff ? "default" : "secondary"}>
                    {isActive ? "Signing in..." : acc.roleBadge}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
