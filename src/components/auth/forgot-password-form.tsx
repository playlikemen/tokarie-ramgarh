"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { forgotPasswordSchema } from "@/server/validators/account";

interface ForgotPasswordFormProps {
  emailEnabled: boolean;
  supportEmail: string;
}

export function ForgotPasswordForm({
  emailEnabled,
  supportEmail,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      setFieldErrors(flattened.fieldErrors);
      setFormError(flattened.formErrors[0] ?? "Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const result = await authClient.requestPasswordReset({
        email: parsed.data.email,
        redirectTo,
      });

      if (result.error) {
        const msg =
          result.error.status === 429 ||
          result.error.code === "TOO_MANY_REQUESTS"
            ? "Too many password reset requests. Please wait a minute and try again."
            : (result.error.message ??
              "Could not process password reset request. Please try again.");
        setFormError(msg);
        toast.error(msg);
        setSubmitting(false);
        return;
      }

      setSubmitted(true);
      setSubmitting(false);
    } catch {
      const msg = "Network error while requesting password reset. Please try again.";
      setFormError(msg);
      toast.error(msg);
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-eyebrow text-terracotta-600">Password Recovery</p>
        <h2 className="text-h2 text-ink-900">Forgot password</h2>
        <p className="text-sm text-ink-600">
          Enter your registered email address to request a password reset link.
        </p>
      </div>

      {!emailEnabled ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-warning-600/30 bg-warning-100 px-3.5 py-3 text-sm text-ink-900"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-warning-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Automated email delivery is offline</p>
            <p className="text-xs text-ink-700">
              Password reset emails are not enabled on this server right now. You
              can reach our team on the{" "}
              <Link href="/contact" className="font-semibold text-forest-700 underline">
                Contact &amp; Support
              </Link>{" "}
              page
              {supportEmail && supportEmail !== "support@example.com"
                ? ` or email ${supportEmail}`
                : ""}{" "}
              for assistance.
            </p>
          </div>
        </div>
      ) : null}

      {submitted ? (
        <div
          role="status"
          aria-live="polite"
          className="space-y-3 rounded-[var(--radius-md)] border border-forest-500/30 bg-forest-100/70 p-4 text-sm text-ink-900"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 size-5 shrink-0 text-forest-700"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">
                {emailEnabled
                  ? "Check your email for the reset link"
                  : "Request recorded — email delivery disabled"}
              </p>
              <p className="text-xs text-ink-700">
                {emailEnabled
                  ? `If an account exists for ${email}, we sent a reset link that remains valid for 1 hour.`
                  : "Because outbound email is currently disabled on this environment, no email was sent. Please contact support to receive a manual reset link."}
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/login">Return to Sign in</Link>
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

          <Field
            id="forgot-email"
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

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full"
          >
            Request reset link
          </Button>
        </form>
      )}

      <p className="border-t border-beige-300 pt-4 text-center text-sm text-ink-600">
        Remembered your password?{" "}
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
