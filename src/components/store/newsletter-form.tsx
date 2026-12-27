"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { subscribeNewsletter } from "@/server/actions/newsletter";

interface NewsletterFormProps {
  tone?: "light" | "dark";
}

export function NewsletterForm({ tone = "light" }: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    startTransition(async () => {
      const res = await subscribeNewsletter({ email });
      if (!res.ok) {
        const msg =
          res.error.fieldErrors?.email?.[0] ?? res.error.message;
        setError(msg);
        toast.error(msg);
        return;
      }
      setSuccessMessage(res.data.message);
      setEmail("");
      toast.success("Subscribed to Ramgarh की Tokrie updates");
    });
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-md space-y-2" noValidate>
      <label
        htmlFor={`newsletter-email-${tone}`}
        className={
          tone === "dark"
            ? "block text-xs font-semibold tracking-[0.04em] text-cream-100/80 uppercase"
            : "block text-sm font-medium text-ink-900"
        }
      >
        Email address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={`newsletter-email-${tone}`}
          type="email"
          name="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-invalid={error ? true : undefined}
          className={
            tone === "dark"
              ? "border-forest-700 bg-forest-800 text-cream-50 placeholder:text-cream-100/50"
              : "bg-cream-50"
          }
        />
        <Button
          type="submit"
          variant={tone === "dark" ? "accent" : "primary"}
          loading={isPending}
          className="shrink-0"
        >
          Subscribe
        </Button>
      </div>
      {error ? (
        <p
          role="alert"
          aria-live="polite"
          className={
            tone === "dark"
              ? "text-xs font-medium text-terracotta-100"
              : "text-xs font-medium text-danger-600"
          }
        >
          {error}
        </p>
      ) : null}
      {successMessage ? (
        <p
          role="status"
          aria-live="polite"
          className={
            tone === "dark"
              ? "inline-flex items-center gap-1.5 text-xs font-medium text-forest-100"
              : "inline-flex items-center gap-1.5 text-xs font-medium text-forest-700"
          }
        >
          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </p>
      ) : null}
    </form>
  );
}
