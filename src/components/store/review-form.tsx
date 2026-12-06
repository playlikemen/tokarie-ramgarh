"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BadgeCheck, Star } from "lucide-react";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { submitReviewAction } from "@/server/actions/reviews";

interface ReviewFormProps {
  productId: string;
  isSignedIn: boolean;
  alreadyReviewed: boolean;
  existingStatus: "pending" | "approved" | "rejected" | null;
  verifiedPurchase: boolean;
}

export function ReviewForm({
  productId,
  isSignedIn,
  alreadyReviewed,
  existingStatus,
  verifiedPurchase,
}: ReviewFormProps) {
  const pathname = usePathname();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);

  if (!isSignedIn) {
    return (
      <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5">
        <h3 className="font-display text-lg text-ink-900">Write a Review</h3>
        <p className="mt-1 text-sm text-ink-600">
          Sign in to share your experience with this product. All reviews go
          through moderation before appearing publicly.
        </p>
        <div className="mt-4">
          <Button asChild variant="outline">
            <Link href={`/login?next=${encodeURIComponent(pathname || "/")}`}>
              Sign in to review
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (alreadyReviewed || submitted) {
    const statusText = submitted
      ? "Your review has been submitted and is pending moderation."
      : existingStatus === "approved"
        ? "Your review is published below."
        : existingStatus === "rejected"
          ? "Your previous review submission was not approved."
          : "Your review is currently pending moderation.";

    return (
      <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5">
        <h3 className="font-display text-lg text-ink-900">
          Review Submitted
        </h3>
        <p className="mt-1 text-sm text-ink-700">{statusText}</p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});

    const res = await submitReviewAction({
      productId,
      rating,
      title,
      body,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error.message);
      setFieldErrors(res.error.fieldErrors ?? {});
      return;
    }

    setSubmitted(true);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg text-ink-900">Write a Review</h3>
        {verifiedPurchase ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-forest-700">
            <BadgeCheck className="size-3.5" aria-hidden="true" />
            Verified buyer (Delivered order found)
          </span>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <span className="text-sm font-medium text-ink-900">Your rating</span>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
              onClick={() => setRating(star)}
              className="inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] hover:bg-beige-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
            >
              <Star
                className={cn(
                  "size-5 transition-colors",
                  star <= rating
                    ? "fill-terracotta-500 text-terracotta-500"
                    : "text-ink-300",
                )}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>

      <Field
        label="Review title"
        id="review-title"
        error={fieldErrors.title?.[0]}
        required
      >
        <Input
          id="review-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Short summary of your experience"
          required
          minLength={3}
          maxLength={120}
        />
      </Field>

      <Field
        label="Your review"
        id="review-body"
        error={fieldErrors.body?.[0]}
        required
      >
        <Textarea
          id="review-body"
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share quality, packaging, taste or craft details..."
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

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-ink-500">
          Reviews are published after moderation.
        </p>
        <Button type="submit" variant="primary" loading={submitting}>
          Submit Review
        </Button>
      </div>
    </form>
  );
}
