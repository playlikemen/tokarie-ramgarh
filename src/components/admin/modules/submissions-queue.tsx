"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Clock, Inbox, XCircle } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  approveSubmissionAction,
  rejectSubmissionAction,
} from "@/server/actions/admin/submissions";
import type { AdminSubmissionRow } from "@/server/services/admin-sellers";

interface SubmissionsQueueProps {
  rows: AdminSubmissionRow[];
  total: number;
  page: number;
  pageSize: number;
  activeStatus: "pending" | "approved" | "rejected" | "all";
  counts: {
    pending: number;
    approved: number;
    rejected: number;
  };
}

function formatDateIst(val: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(val));
}

export function SubmissionsQueue({
  rows,
  total,
  page,
  pageSize,
  activeStatus,
  counts,
}: SubmissionsQueueProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [modalMode, setModalMode] = useState<"approve" | "reject" | null>(null);
  const [selected, setSelected] = useState<AdminSubmissionRow | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function buildHref(nextStatus: string, nextPage = 1) {
    const params = new URLSearchParams();
    if (nextStatus !== "pending") params.set("status", nextStatus);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  function openAction(sub: AdminSubmissionRow, mode: "approve" | "reject") {
    setSelected(sub);
    setModalMode(mode);
    setReviewNotes("");
  }

  async function handleConfirm() {
    if (!selected || !modalMode) return;
    setBusy(true);

    if (modalMode === "approve") {
      const res = await approveSubmissionAction({
        id: selected.id,
        reviewNotes: reviewNotes || null,
      });
      setBusy(false);
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(
        "Submission approved — pending seller profile created. Review and activate when ready.",
      );
      setModalMode(null);
      setSelected(null);
      router.refresh();
      return;
    }

    const res = await rejectSubmissionAction({
      id: selected.id,
      reviewNotes,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Submission marked as rejected.");
    setModalMode(null);
    setSelected(null);
    router.refresh();
  }

  const tabs = [
    { key: "pending", label: `Pending (${counts.pending})` },
    { key: "approved", label: `Approved (${counts.approved})` },
    { key: "rejected", label: `Rejected (${counts.rejected})` },
    { key: "all", label: "All" },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-beige-300 pb-3">
        {tabs.map((tab) => {
          const active = activeStatus === tab.key;
          return (
            <Link
              key={tab.key}
              href={buildHref(tab.key, 1)}
              className={cn(
                "rounded-[var(--radius-sm)] px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-forest-700 text-cream-50"
                  : "border border-beige-300 bg-cream-50 text-ink-700 hover:bg-beige-200",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={`No ${activeStatus === "all" ? "" : activeStatus} submissions`}
          description="Applications from the public Sell With Us page appear here for verification before any seller goes public."
          actionLabel="View Sellers"
          actionHref="/admin/sellers"
        />
      ) : (
        <div className="space-y-4">
          {rows.map((sub) => (
            <article
              key={sub.id}
              className="space-y-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-beige-300 pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl text-ink-900">
                      {sub.businessName}
                    </h2>
                    <StatusBadge status={sub.status} />
                    {sub.sellerCategory ? (
                      <Badge variant="outline">{sub.sellerCategory}</Badge>
                    ) : null}
                    {sub.categoryHint ? (
                      <Badge variant="secondary">{sub.categoryHint}</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-ink-600">
                    Submitted {formatDateIst(sub.createdAt)} · Contact:{" "}
                    <strong className="text-ink-900">{sub.contactPerson}</strong>{" "}
                    · <span className="tabular-nums">{sub.phone}</span>
                    {sub.email ? ` · ${sub.email}` : ""}
                  </p>
                </div>

                {sub.status === "pending" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openAction(sub, "approve")}
                    >
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      <span>Approve & Create Seller</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openAction(sub, "reject")}
                    >
                      <XCircle
                        className="size-4 text-danger-600"
                        aria-hidden="true"
                      />
                      <span>Reject</span>
                    </Button>
                  </div>
                ) : sub.createdSellerId ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/sellers/${sub.createdSellerId}`}>
                      Open Seller Profile
                    </Link>
                  </Button>
                ) : null}
              </div>

              <div className="grid gap-4 md:grid-cols-12">
                <div className="space-y-2 md:col-span-8">
                  <div>
                    <p className="text-xs font-semibold text-ink-600 uppercase">
                      Product Summary
                    </p>
                    <p className="mt-1 text-sm text-ink-900">
                      {sub.productSummary}
                    </p>
                  </div>
                  {sub.message ? (
                    <div>
                      <p className="text-xs font-semibold text-ink-600 uppercase">
                        Additional Message
                      </p>
                      <p className="mt-1 text-sm text-ink-700">{sub.message}</p>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 text-xs md:col-span-4">
                  <p className="font-semibold text-ink-700 uppercase">
                    Location Info
                  </p>
                  <p className="text-ink-900">
                    Reported locality: <strong>{sub.localityText}</strong>
                  </p>
                  <p className="text-ink-600">
                    Matched locality: {sub.localityName ?? "Not matched"}
                  </p>
                  <p className="text-ink-600 tabular-nums">
                    PIN Code: {sub.pincode ?? "Not provided"}
                  </p>
                  {sub.registrationNumber ? (
                    <p className="font-mono text-ink-900">
                      Reg / SHG ID: {sub.registrationNumber}
                    </p>
                  ) : null}
                  {sub.certificationType && sub.certificationType !== "NONE" ? (
                    <p className="text-ink-700">
                      Certification: <strong>{sub.certificationType}</strong>
                      {sub.certificationNumber
                        ? ` (${sub.certificationNumber})`
                        : ""}
                    </p>
                  ) : null}
                  {sub.reviewedAt ? (
                    <p className="flex items-center gap-1 border-t border-beige-300 pt-2 text-ink-600">
                      <Clock className="size-3.5" aria-hidden="true" />
                      <span>Reviewed {formatDateIst(sub.reviewedAt)}</span>
                    </p>
                  ) : null}
                  {sub.reviewNotes ? (
                    <p className="text-ink-700">
                      <strong>Review notes:</strong> {sub.reviewNotes}
                    </p>
                  ) : null}
                </div>
              </div>
            </article>
          ))}

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            buildHref={(p) => buildHref(activeStatus, p)}
          />
        </div>
      )}

      <Dialog
        open={modalMode !== null}
        onOpenChange={(o) => {
          if (!o) {
            setModalMode(null);
            setSelected(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modalMode === "approve"
                ? `Approve ${selected?.businessName ?? ""}`
                : `Reject ${selected?.businessName ?? ""}`}
            </DialogTitle>
            <DialogDescription>
              {modalMode === "approve"
                ? "Approving creates a new seller record with status 'pending' and verification 'unverified'. Nothing appears publicly until an admin activates the seller."
                : "Provide clear review notes explaining why this submission was rejected."}
            </DialogDescription>
          </DialogHeader>

          <Field
            id="submission-review-notes"
            label={
              modalMode === "reject"
                ? "Rejection Reason"
                : "Internal Review Notes (Optional)"
            }
            required={modalMode === "reject"}
          >
            <Textarea
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder={
                modalMode === "reject"
                  ? "Explain why this application is rejected..."
                  : "Optional onboarding note..."
              }
            />
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalMode(null)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={modalMode === "reject" ? "destructive" : "primary"}
              loading={busy}
              onClick={() => void handleConfirm()}
            >
              {modalMode === "approve"
                ? "Confirm Approval"
                : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
