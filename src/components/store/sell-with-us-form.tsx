"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitSellerApplicationAction } from "@/server/actions/sell-with-us";

interface LocalityOption {
  id: string;
  name: string;
  isDemo: boolean;
}

interface SellWithUsFormProps {
  localities: LocalityOption[];
}

export function SellWithUsForm({ localities }: SellWithUsFormProps) {
  const [businessName, setBusinessName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [localityText, setLocalityText] = useState("");
  const [pincode, setPincode] = useState("");
  const [categoryHint, setCategoryHint] = useState("");
  const [productSummary, setProductSummary] = useState("");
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

    const res = await submitSellerApplicationAction({
      businessName,
      contactPerson,
      phone,
      email,
      localityId,
      localityText,
      pincode,
      categoryHint,
      productSummary,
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
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-forest-600/30 bg-forest-100/40 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 size-6 shrink-0 text-forest-700"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <h2 className="text-h3 text-ink-900">Application Received</h2>
            <p className="text-sm text-ink-700">{successMsg}</p>
            <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 text-xs text-ink-700">
              <p className="font-semibold text-ink-900">What happens next?</p>
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>Our marketplace coordinator reviews your product summary and Ramgarh location details.</li>
                <li>We reach out on your contact number to verify seller credentials and packaging readiness.</li>
                <li>Once approved, your storefront profile and product listings go live on Tokrie Ramghar.</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      {/* Honeypot field hidden from screen readers and keyboard focus */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="sell-website">Website</label>
        <input
          id="sell-website"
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
          label="Business / Artisan / Group name"
          id="sell-business"
          error={fieldErrors.businessName?.[0]}
          required
        >
          <Input
            id="sell-business"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Your shop, kitchen, SHG, or studio name"
            required
          />
        </Field>

        <Field
          label="Contact person"
          id="sell-contact"
          error={fieldErrors.contactPerson?.[0]}
          required
        >
          <Input
            id="sell-contact"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            placeholder="Full name"
            required
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="10-digit Mobile number"
          id="sell-phone"
          error={fieldErrors.phone?.[0]}
          required
        >
          <Input
            id="sell-phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="9876543210"
            required
          />
        </Field>

        <Field
          label="Email (optional)"
          id="sell-email"
          error={fieldErrors.email?.[0]}
        >
          <Input
            id="sell-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          label="Registered Ramgarh Locality"
          id="sell-locality-select"
          error={fieldErrors.localityId?.[0]}
        >
          <select
            id="sell-locality-select"
            value={localityId}
            onChange={(e) => setLocalityId(e.target.value)}
            className="h-11 w-full rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 px-3 text-sm text-ink-900 focus:border-forest-700 focus:outline-none"
          >
            <option value="">Select if listed</option>
            {localities.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
                {loc.isDemo ? " (Demo)" : ""}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Block / Town / Village"
          id="sell-locality-text"
          error={fieldErrors.localityText?.[0]}
          required
        >
          <Input
            id="sell-locality-text"
            value={localityText}
            onChange={(e) => setLocalityText(e.target.value)}
            placeholder="e.g., Gola Road, Ramgarh"
            required
          />
        </Field>

        <Field
          label="PIN Code (optional)"
          id="sell-pincode"
          error={fieldErrors.pincode?.[0]}
        >
          <Input
            id="sell-pincode"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit PIN"
          />
        </Field>
      </div>

      <Field
        label="Product category focus (optional)"
        id="sell-category"
        error={fieldErrors.categoryHint?.[0]}
      >
        <Input
          id="sell-category"
          value={categoryHint}
          onChange={(e) => setCategoryHint(e.target.value)}
          placeholder="e.g., Pickles, Bamboo crafts, Handloom, Honey"
        />
      </Field>

      <Field
        label="What do you produce or sell?"
        id="sell-summary"
        error={fieldErrors.productSummary?.[0]}
        required
      >
        <Textarea
          id="sell-summary"
          rows={3}
          value={productSummary}
          onChange={(e) => setProductSummary(e.target.value)}
          placeholder="Describe your products, pack sizes, and production setup..."
          required
          minLength={10}
          maxLength={500}
        />
      </Field>

      <Field
        label="Additional note (optional)"
        id="sell-message"
        error={fieldErrors.message?.[0]}
      >
        <Textarea
          id="sell-message"
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Best time to reach you or any questions..."
          maxLength={1000}
        />
      </Field>

      {errorMsg ? (
        <p className="text-sm font-medium text-danger" role="alert">
          {errorMsg}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <p className="text-xs text-ink-600">
          Images and catalogue upload will be coordinated during onboarding.
        </p>
        <Button type="submit" variant="primary" size="lg" loading={submitting}>
          Submit Seller Application
        </Button>
      </div>
    </form>
  );
}
