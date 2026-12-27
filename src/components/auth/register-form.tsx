"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { registerSchema, sanitizeNextPath } from "@/server/validators/account";

interface RegisterFormProps {
  nextPath: string;
  googleOAuthEnabled?: boolean;
  microsoftOAuthEnabled?: boolean;
}

function mapSignUpError(err: {
  status?: number;
  code?: string;
  message?: string;
}): string {
  if (err.status === 429 || err.code === "TOO_MANY_REQUESTS") {
    return "Too many registration attempts. Please wait a minute and try again.";
  }
  if (
    err.code === "USER_ALREADY_EXISTS" ||
    err.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
    err.message?.toLowerCase().includes("already exists")
  ) {
    return "An account with this email already exists. Try signing in instead.";
  }
  return err.message ?? "Could not create your account. Please try again.";
}

export function RegisterForm({
  nextPath,
  googleOAuthEnabled = false,
  microsoftOAuthEnabled = false,
}: RegisterFormProps) {
  const router = useRouter();
  const safeNext = sanitizeNextPath(nextPath, "/account");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = registerSchema.safeParse({
      name,
      email,
      phone,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      setFieldErrors(flattened.fieldErrors);
      setFormError(
        flattened.formErrors[0] ?? "Please review the highlighted fields.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        fetchOptions: {
          body: {
            phone: parsed.data.phone,
          },
        },
      });

      if (result.error) {
        const msg = mapSignUpError(result.error);
        setFormError(msg);
        toast.error(msg);
        setSubmitting(false);
        return;
      }

      toast.success("Welcome to Ramgarh की Tokrie! Your account is ready.");
      router.push(safeNext);
      router.refresh();
    } catch {
      const msg = "Network error while creating your account. Please try again.";
      setFormError(msg);
      toast.error(msg);
      setSubmitting(false);
    }
  }

  const loginHref =
    safeNext !== "/account"
      ? `/login?next=${encodeURIComponent(safeNext)}`
      : "/login";

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-eyebrow text-terracotta-600">Join the Bazaar</p>
        <h2 className="text-h2 text-ink-900">Create account</h2>
        <p className="text-sm text-ink-600">
          Shop from verified Ramgarh makers and track every order.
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
          id="register-name"
          label="Full name"
          error={fieldErrors.name?.[0]}
          required
        >
          <Input
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            required
          />
        </Field>

        <Field
          id="register-email"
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

        <Field
          id="register-phone"
          label="Mobile number"
          hint="10-digit Indian mobile number for delivery updates"
          error={fieldErrors.phone?.[0]}
          required
        >
          <Input
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
            value={phone}
            onChange={(e) =>
              setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            placeholder="9876543210"
            required
          />
        </Field>

        <div className="space-y-1.5">
          <label
            htmlFor="register-password"
            className="text-sm font-medium text-ink-900"
          >
            <span>Password</span>
            <span className="ml-0.5 text-danger-600" aria-hidden="true">
              *
            </span>
          </label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={fieldErrors.password?.[0] ? true : undefined}
              aria-describedby={
                fieldErrors.password?.[0]
                  ? "register-password-hint register-password-error"
                  : "register-password-hint"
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
          <p id="register-password-hint" className="text-xs text-ink-600">
            At least 8 characters.
          </p>
          {fieldErrors.password?.[0] ? (
            <p
              id="register-password-error"
              role="alert"
              aria-live="polite"
              className="text-xs font-medium text-danger-600"
            >
              {fieldErrors.password[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-confirm-password"
            className="text-sm font-medium text-ink-900"
          >
            <span>Confirm password</span>
            <span className="ml-0.5 text-danger-600" aria-hidden="true">
              *
            </span>
          </label>
          <div className="relative">
            <Input
              id="register-confirm-password"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={fieldErrors.confirmPassword?.[0] ? true : undefined}
              aria-describedby={
                fieldErrors.confirmPassword?.[0]
                  ? "register-confirm-error"
                  : undefined
              }
              className="pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              aria-pressed={showConfirm}
              className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-600 transition-colors hover:bg-beige-200 hover:text-ink-900"
            >
              {showConfirm ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword?.[0] ? (
            <p
              id="register-confirm-error"
              role="alert"
              aria-live="polite"
              className="text-xs font-medium text-danger-600"
            >
              {fieldErrors.confirmPassword[0]}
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
          Create account
        </Button>
      </form>

      <div className="space-y-3">
        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-beige-300" />
          <span className="px-3 text-xs font-medium text-ink-500">or continue with</span>
          <div className="flex-1 border-t border-beige-300" />
        </div>
        <OAuthButtons
          callbackURL={safeNext}
          googleEnabled={googleOAuthEnabled}
          microsoftEnabled={microsoftOAuthEnabled}
        />
      </div>

      <p className="border-t border-beige-300 pt-4 text-center text-sm text-ink-600">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-forest-700 hover:underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
