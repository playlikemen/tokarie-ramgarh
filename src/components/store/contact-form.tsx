"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitContactAction } from "@/server/actions/contact";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});

    const res = await submitContactAction({
      name,
      email,
      phone,
      subject,
      message,
      website,
    });

    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error.message);
      setFieldErrors(res.error.fieldErrors ?? {});
      return;
    }

    setSuccessMsg(res.data.message);
  }

  if (successMsg) {
    return (
      <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-forest-600/30 bg-forest-100/40 p-6">
        <CheckCircle2
          className="mt-0.5 size-6 shrink-0 text-forest-700"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h2 className="text-h3 text-ink-900">Message Sent</h2>
          <p className="text-sm text-ink-700">{successMsg}</p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Your name"
          id="contact-name"
          error={fieldErrors.name?.[0]}
          required
        >
          <Input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
        <Field
          label="Email"
          id="contact-email"
          error={fieldErrors.email?.[0]}
          required
        >
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Mobile number (optional)"
          id="contact-phone"
          error={fieldErrors.phone?.[0]}
        >
          <Input
            id="contact-phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="10-digit mobile"
          />
        </Field>
        <Field
          label="Subject"
          id="contact-subject"
          error={fieldErrors.subject?.[0]}
          required
        >
          <Input
            id="contact-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </Field>
      </div>

      <Field
        label="Message"
        id="contact-message"
        error={fieldErrors.message?.[0]}
        required
      >
        <Textarea
          id="contact-message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          minLength={10}
          maxLength={2000}
        />
      </Field>

      {errorMsg ? (
        <p className="text-sm font-medium text-danger" role="alert">
          {errorMsg}
        </p>
      ) : null}

      <Button type="submit" variant="primary" size="lg" loading={submitting}>
        Send Message
      </Button>
    </form>
  );
}
