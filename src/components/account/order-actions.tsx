"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useState } from "react";
import { Check, Copy, CreditCard, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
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
import { formatINR } from "@/lib/money";
import {
  cancelCustomerOrderAction,
  requestReturnOrderAction,
} from "@/server/actions/account";
import {
  markRazorpayFailedClientAction,
  retryRazorpayPaymentAction,
  switchOrderToCodAction,
  verifyRazorpayPaymentAction,
} from "@/server/actions/checkout";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (
    event: string,
    handler: (resp: {
      error?: { code?: string; description?: string };
    }) => void,
  ) => void;
}

interface RazorpayWindow {
  Razorpay?: new (options: {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill: { name: string; email: string; contact: string };
    theme: { color: string };
    handler: (resp: RazorpaySuccessResponse) => void;
    modal?: { ondismiss?: () => void };
  }) => RazorpayCheckoutInstance;
}

export function CopyTrackingButton({
  trackingNumber,
}: {
  trackingNumber: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopied(true);
      toast.success("Tracking number copied.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy tracking number.");
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      aria-label={`Copy tracking number ${trackingNumber}`}
    >
      {copied ? (
        <Check className="size-3.5 text-forest-700" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5" aria-hidden="true" />
      )}
      <span>{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}

interface OrderActionsProps {
  orderId: string;
  orderNumber: string;
  totalPaise: number;
  canDirectCancel: boolean;
  canRequestCancel: boolean;
  canRequestReturn: boolean;
  returnWindowDays: number;
  returnWindowDeadlineIso: string | null;
  canRetryPayment: boolean;
  canSwitchToCod: boolean;
  onlinePaymentsEnabled: boolean;
}

export function OrderActions({
  orderId,
  orderNumber,
  totalPaise,
  canDirectCancel,
  canRequestCancel,
  canRequestReturn,
  returnWindowDays,
  returnWindowDeadlineIso,
  canRetryPayment,
  canSwitchToCod,
  onlinePaymentsEnabled,
}: OrderActionsProps) {
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);

  const hasAnyAction =
    canDirectCancel ||
    canRequestCancel ||
    canRequestReturn ||
    canRetryPayment ||
    canSwitchToCod;

  async function handleCancelSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setReasonError(null);

    const trimmed = reason.trim();
    if (!canDirectCancel && trimmed.length < 5) {
      setReasonError("Please provide a reason (at least 5 characters).");
      return;
    }

    setSubmitting(true);
    const res = await cancelCustomerOrderAction({
      orderId,
      reason: trimmed,
    });
    setSubmitting(false);

    if (!res.ok) {
      const errMsg = res.error.fieldErrors?.reason?.[0] ?? res.error.message;
      setReasonError(errMsg);
      toast.error(res.error.message);
      return;
    }

    toast.success(
      res.data.status === "cancelled"
        ? `Order ${orderNumber} has been cancelled.`
        : `Cancellation request submitted for ${orderNumber}.`,
    );
    setCancelOpen(false);
    setReason("");
    router.refresh();
  }

  async function handleReturnSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setReasonError(null);

    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setReasonError("Please describe why you are requesting a return (at least 5 characters).");
      return;
    }

    setSubmitting(true);
    const res = await requestReturnOrderAction({
      orderId,
      reason: trimmed,
    });
    setSubmitting(false);

    if (!res.ok) {
      const errMsg = res.error.fieldErrors?.reason?.[0] ?? res.error.message;
      setReasonError(errMsg);
      toast.error(res.error.message);
      return;
    }

    toast.success(`Return request submitted for ${orderNumber}.`);
    setReturnOpen(false);
    setReason("");
    router.refresh();
  }

  async function handleRetryPayment() {
    setPaymentBusy(true);
    const res = await retryRazorpayPaymentAction({ orderId });
    setPaymentBusy(false);

    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    const rzConstructor = (window as unknown as RazorpayWindow).Razorpay;
    if (!rzConstructor) {
      toast.error(
        "Payment gateway script is still loading. Please try again in a moment.",
      );
      return;
    }

    const gateway = res.data.gateway;
    const rzp = new rzConstructor({
      key: gateway.keyId,
      amount: gateway.amountPaise,
      currency: gateway.currency,
      name: "Ramgarh की Tokrie",
      description: `Order ${orderNumber}`,
      order_id: gateway.razorpayOrderId,
      prefill: gateway.prefill,
      theme: { color: "#174C37" },
      handler: async (resp) => {
        const verifyRes = await verifyRazorpayPaymentAction({
          orderId,
          razorpayOrderId: resp.razorpay_order_id,
          razorpayPaymentId: resp.razorpay_payment_id,
          razorpaySignature: resp.razorpay_signature,
        });
        if (!verifyRes.ok) {
          toast.error(verifyRes.error.message);
          return;
        }
        toast.success("Payment verified successfully.");
        router.refresh();
      },
      modal: {
        ondismiss: async () => {
          await markRazorpayFailedClientAction({
            orderId,
            razorpayOrderId: gateway.razorpayOrderId,
            failureCode: "DISMISSED",
            failureReason: "Payment popup dismissed before completion.",
          });
          toast.error("Payment was not completed.");
          router.refresh();
        },
      },
    });

    rzp.on("payment.failed", async (resp) => {
      await markRazorpayFailedClientAction({
        orderId,
        razorpayOrderId: gateway.razorpayOrderId,
        failureCode: resp.error?.code,
        failureReason: resp.error?.description,
      });
      toast.error(resp.error?.description ?? "Payment failed.");
      router.refresh();
    });

    rzp.open();
  }

  async function handleSwitchToCod() {
    setPaymentBusy(true);
    const res = await switchOrderToCodAction({ orderId });
    setPaymentBusy(false);

    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    toast.success(`Order ${orderNumber} switched to Cash on Delivery.`);
    router.refresh();
  }

  if (!hasAnyAction) return null;

  const formattedReturnDeadline = returnWindowDeadlineIso
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeZone: "Asia/Kolkata",
      }).format(new Date(returnWindowDeadlineIso))
    : null;

  return (
    <>
      {onlinePaymentsEnabled && canRetryPayment ? (
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
        {canRetryPayment ? (
          <Button
            type="button"
            variant="primary"
            loading={paymentBusy}
            onClick={handleRetryPayment}
          >
            <CreditCard className="size-4" aria-hidden="true" />
            <span>Retry Payment · {formatINR(totalPaise)}</span>
          </Button>
        ) : null}

        {canSwitchToCod ? (
          <Button
            type="button"
            variant="outline"
            loading={paymentBusy}
            onClick={handleSwitchToCod}
          >
            <span>Switch to Cash on Delivery</span>
          </Button>
        ) : null}

        {canDirectCancel || canRequestCancel ? (
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              setReason("");
              setReasonError(null);
              setCancelOpen(true);
            }}
          >
            <XCircle className="size-4" aria-hidden="true" />
            <span>
              {canDirectCancel ? "Cancel Order" : "Request Cancellation"}
            </span>
          </Button>
        ) : null}

        {canRequestReturn ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setReason("");
                setReasonError(null);
                setReturnOpen(true);
              }}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>Request Return</span>
            </Button>
            {formattedReturnDeadline ? (
              <span className="text-xs text-ink-600">
                Eligible until {formattedReturnDeadline} ({returnWindowDays}-day
                return window)
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {canDirectCancel
                ? `Cancel order ${orderNumber}?`
                : `Request cancellation for ${orderNumber}`}
            </DialogTitle>
            <DialogDescription>
              {canDirectCancel
                ? "Because this Cash on Delivery order has not been confirmed yet, it will be cancelled immediately and reserved items will be released."
                : "This order has already been confirmed or paid. Our operations team will review your cancellation request."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCancelSubmit} className="space-y-4">
            <Field
              id="cancel-reason"
              label={
                canDirectCancel
                  ? "Reason for cancelling (optional)"
                  : "Reason for cancellation"
              }
              error={reasonError ?? undefined}
              required={!canDirectCancel}
            >
              <Textarea
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tell us why you would like to cancel this order..."
                required={!canDirectCancel}
              />
            </Field>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelOpen(false)}
                disabled={submitting}
              >
                Keep Order
              </Button>
              <Button type="submit" variant="destructive" loading={submitting}>
                {canDirectCancel ? "Confirm Cancel" : "Submit Request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request return for {orderNumber}</DialogTitle>
            <DialogDescription>
              Tell us what issue you noticed with your delivered order. Our team
              will review and follow up.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleReturnSubmit} className="space-y-4">
            <Field
              id="return-reason"
              label="Return reason"
              error={reasonError ?? undefined}
              required
            >
              <Textarea
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe damaged, missing, or incorrect items..."
                required
              />
            </Field>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReturnOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                Submit Return Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
