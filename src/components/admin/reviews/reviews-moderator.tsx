"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  CheckCircle2,
  MessageSquare,
  Search,
  Star,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { moderateReviewAction } from "@/server/actions/admin/reviews";

export interface SerializedAdminReview {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  userId: string;
  authorName: string;
  verifiedPurchase: boolean;
  rating: number;
  title: string;
  body: string;
  status: "pending" | "approved" | "rejected";
  moderatedAt: string | null;
  createdAt: string;
}

interface ReviewsModeratorProps {
  rows: SerializedAdminReview[];
  counts: {
    pending: number;
    approved: number;
    rejected: number;
    all: number;
  };
  statusFilter: "pending" | "approved" | "rejected" | "all";
  q: string;
  total: number;
  page: number;
  pageSize: number;
}

const dtFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export function ReviewsModerator({
  rows,
  counts,
  statusFilter,
  q: initialQ,
  total,
  page,
  pageSize,
}: ReviewsModeratorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(initialQ);
  const [modalTarget, setModalTarget] = useState<{
    review: SerializedAdminReview;
    decision: "approved" | "rejected";
  } | null>(null);
  const [note, setNote] = useState("");
  const [modalBusy, setModalBusy] = useState(false);

  function buildReviewsUrl(patch: {
    status?: string;
    q?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const nextStatus = patch.status ?? statusFilter;
    const nextQ = patch.q !== undefined ? patch.q : initialQ;
    const nextPage = patch.page ?? page;
    if (nextStatus && nextStatus !== "pending") params.set("status", nextStatus);
    if (nextQ) params.set("q", nextQ);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/admin/reviews?${qs}` : "/admin/reviews";
  }

  function handleTabChange(nextStatus: string) {
    startTransition(() => {
      router.push(buildReviewsUrl({ status: nextStatus, page: 1 }));
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(() => {
      router.push(buildReviewsUrl({ q: q.trim(), page: 1 }));
    });
  }

  function openModerationDialog(
    review: SerializedAdminReview,
    decision: "approved" | "rejected",
  ) {
    setNote("");
    setModalTarget({ review, decision });
  }

  async function submitModeration() {
    if (!modalTarget) return;
    setModalBusy(true);
    try {
      const res = await moderateReviewAction({
        reviewId: modalTarget.review.id,
        decision: modalTarget.decision,
        note: note.trim() || undefined,
      });

      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }

      toast.success(
        `Review ${modalTarget.decision}. Product rating updated to ${res.data.ratingAvg} (${res.data.ratingCount} review(s)).`,
      );
      setModalTarget(null);
      router.refresh();
    } finally {
      setModalBusy(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl text-ink-900">
          Reviews Moderation
        </h1>
        <p className="text-sm text-ink-600">
          Approve or reject customer reviews. Product ratings recalculate in the
          same transaction.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs value={statusFilter} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="pending">
              Pending ({counts.pending})
            </TabsTrigger>
            <TabsTrigger value="approved">
              Approved ({counts.approved})
            </TabsTrigger>
            <TabsTrigger value="rejected">
              Rejected ({counts.rejected})
            </TabsTrigger>
            <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
          </TabsList>
        </Tabs>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search product, author, or text..."
              className="min-h-9 w-64 pl-9 text-sm"
            />
          </div>
          <Button type="submit" size="sm" loading={isPending}>
            Search
          </Button>
          {initialQ ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQ("");
                startTransition(() => {
                  router.push(buildReviewsUrl({ q: "", page: 1 }));
                });
              }}
            >
              <X className="size-4" aria-hidden="true" />
              Clear
            </Button>
          ) : null}
        </form>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title={
            statusFilter === "pending"
              ? "No pending reviews"
              : "No reviews match this filter"
          }
          description="New customer reviews submitted from product pages will queue here for approval."
        />
      ) : (
        <div className="space-y-4">
          {rows.map((review) => (
            <article
              key={review.id}
              className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/products/${review.productSlug}`}
                      className="font-semibold text-forest-700 hover:underline underline-offset-4"
                    >
                      {review.productName}
                    </Link>
                    <StatusBadge status={review.status} />
                    {review.verifiedPurchase ? (
                      <Badge variant="verified">Verified Purchase</Badge>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-600">
                    <div
                      className="inline-flex items-center gap-0.5 text-terracotta-600"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`size-3.5 ${
                            idx < review.rating
                              ? "fill-terracotta-500 text-terracotta-600"
                              : "text-ink-300"
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span>By {review.authorName}</span>
                    <span className="tabular-nums">
                      Submitted {dtFormatter.format(new Date(review.createdAt))}
                    </span>
                    {review.moderatedAt ? (
                      <span className="tabular-nums">
                        · Moderated{" "}
                        {dtFormatter.format(new Date(review.moderatedAt))}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {review.status !== "approved" ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openModerationDialog(review, "approved")}
                    >
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      Approve
                    </Button>
                  ) : null}
                  {review.status !== "rejected" ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => openModerationDialog(review, "rejected")}
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      Reject
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 space-y-1 border-t border-beige-300 pt-3">
                <h2 className="font-semibold text-ink-900">{review.title}</h2>
                <p className="text-sm leading-relaxed text-ink-700">
                  {review.body}
                </p>
              </div>
            </article>
          ))}

          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              buildHref={(p) => buildReviewsUrl({ page: p })}
            />
          ) : null}
        </div>
      )}

      <Dialog
        open={Boolean(modalTarget)}
        onOpenChange={(open) => {
          if (!open && !modalBusy) setModalTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modalTarget?.decision === "approved"
                ? "Approve review?"
                : "Reject review?"}
            </DialogTitle>
            <DialogDescription>
              {modalTarget?.decision === "approved"
                ? `This review for "${modalTarget.review.productName}" will become publicly visible and the product's average rating will update.`
                : `This review for "${modalTarget?.review.productName}" will be hidden from the storefront and excluded from the product's average rating.`}
            </DialogDescription>
          </DialogHeader>

          <Field
            id="moderation-note"
            label="Moderation Note (optional)"
            hint="Recorded in the admin audit log."
          >
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Optional reason for approval or rejection..."
            />
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={modalBusy}
              onClick={() => setModalTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={
                modalTarget?.decision === "rejected" ? "destructive" : "primary"
              }
              loading={modalBusy}
              onClick={submitModeration}
            >
              {modalTarget?.decision === "approved"
                ? "Confirm Approval"
                : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
