"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { resetPasswordSchema } from "@/server/validators/account";

interface ResetPasswordFormProps {
  token: string | null;
  tokenError: string | null;
}

export function ResetPasswordForm({
  token,
  tokenError,
}: ResetPasswordFormProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (!token || tokenError === "INVALID_TOKEN") {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-eyebrow text-terracotta-600">Password Recovery</p>
          <h2 className="text-h2 text-ink-900">Reset link unavailable</h2>
        </div>

        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-danger-600/30 bg-danger-100 p-4 text-sm text-danger-600"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            This password reset link is missing, invalid, or has expired. Reset
            links expire after 1 hour.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/login">Back to Sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = resetPasswordSchema.safeParse({
      token: token ?? "",
      newPassword,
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
      const result = await authClient.resetPassword({
        newPassword: parsed.data.newPassword,
        token: parsed.data.token,
      });

      if (result.error) {
        const msg =
          result.error.code === "INVALID_TOKEN"
            ? "This reset link has expired or is no longer valid. Please request a new one."
            : result.error.status === 429
              ? "Too many attempts. Please wait a minute and try again."
              : (result.error.message ??
                "Could not reset password. Please request a new link.");
        setFormError(msg);
        toast.error(msg);
        setSubmitting(false);
        return;
      }

      toast.success("Your password has been updated.");
      setDone(true);
      setSubmitting(false);
    } catch {
      const msg = "Network error while resetting password. Please try again.";
      setFormError(msg);
      toast.error(msg);
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-eyebrow text-terracotta-600">Password Recovery</p>
        <h2 className="text-h2 text-ink-900">Set a new password</h2>
        <p className="text-sm text-ink-600">
          Choose a strong password of at least 8 characters.
        </p>
      </div>

      {done ? (
        <div
          role="status"
          aria-live="polite"
          className="space-y-4 rounded-[var(--radius-md)] border border-forest-500/30 bg-forest-100/70 p-4 text-sm text-ink-900"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 size-5 shrink-0 text-forest-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Password updated</p>
              <p className="mt-1 text-xs text-ink-700">
                You can now sign in with your new password.
              </p>
            </div>
          </div>
          <Button asChild variant="primary" className="w-full">
            <Link href="/login">Continue to Sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? (
            <div
              role="alert"
              aria-live="polite"
              className="rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100 px-3.5 py-2.5 text-sm text-danger-600"
            >
              {formError}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="reset-new-password"
              className="text-sm font-medium text-ink-900"
            >
              <span>New password</span>
              <span className="ml-0.5 text-danger-600" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <Input
                id="reset-new-password"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-invalid={fieldErrors.newPassword?.[0] ? true : undefined}
                aria-describedby={
                  fieldErrors.newPassword?.[0]
                    ? "reset-new-error"
                    : "reset-new-hint"
                }
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? "Hide password" : "Show password"}
                aria-pressed={showNew}
                className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-600 transition-colors hover:bg-beige-200 hover:text-ink-900"
              >
                {showNew ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p id="reset-new-hint" className="text-xs text-ink-600">
              Minimum 8 characters.
            </p>
            {fieldErrors.newPassword?.[0] ? (
              <p
                id="reset-new-error"
                role="alert"
                aria-live="polite"
                className="text-xs font-medium text-danger-600"
              >
                {fieldErrors.newPassword[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm-password"
              className="text-sm font-medium text-ink-900"
            >
              <span>Confirm new password</span>
              <span className="ml-0.5 text-danger-600" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <Input
                id="reset-confirm-password"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={fieldErrors.confirmPassword?.[0] ? true : undefined}
                aria-describedby={
                  fieldErrors.confirmPassword?.[0]
                    ? "reset-confirm-error"
                    : undefined
                }
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm ? "Hide confirm password" : "Show confirm password"
                }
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
                id="reset-confirm-error"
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
            Update password
          </Button>
        </form>
      )}

      <p className="border-t border-beige-300 pt-4 text-center text-sm text-ink-600">
        <Link
          href="/login"
          className="font-semibold text-forest-700 hover:underline underline-offset-4"
        >
          Back to Sign in
        </Link>
      </p>
    </div>
  );
}
