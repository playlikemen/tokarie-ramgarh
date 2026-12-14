"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Printer,
  RotateCcw,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSection } from "@/components/admin/form-section";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Field } from "@/components/shared/field";
import { Price } from "@/components/shared/price";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import {
  reconcileAdminPaymentAction,
  refundAdminOrderAction,
  transitionAdminOrderStatusAction,
  updateAdminOrderNotesAction,
  updateAdminOrderShippingAction,
} from "@/server/actions/admin/orders";
import { SETTLEMENT_STATUS_VALUES } from "@/server/validators/admin-orders";
import type { ShippingAddressSnapshot } from "@/server/db/schema/orders";
import type { OrderStatus } from "@/server/services/order-status";

export interface SerializedOrderDetail {
  order: {
    id: string;
    orderNumber: string;
    userId: string;
    status: OrderStatus;
    paymentMethod: "cod" | "razorpay";
    paymentStatus: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    shippingAddress: ShippingAddressSnapshot;
    deliveryInstructions: string | null;
    itemsSubtotalPaise: number;
    discountPaise: number;
    shippingPaise: number;
    totalPaise: number;
    couponCode: string | null;
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    expectedDeliveryDate: string | null;
    internalNotes: string | null;
    deliveryNotes: string | null;
    placedAt: string;
    deliveredAt: string | null;
    cancelledAt: string | null;
    cancelReason: string | null;
  };
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    status: string;
  } | null;
  items: Array<{
    id: string;
    productId: string;
    variantId: string;
    sellerId: string;
    sellerName: string | null;
    sellerSlug: string | null;
    productName: string;
    variantName: string;
    sku: string;
    imageUrl: string | null;
    unitPricePaise: number;
    unitMrpPaise: number;
    quantity: number;
    lineDiscountPaise: number;
    lineTotalPaise: number;
  }>;
  payments: Array<{
    id: string;
    method: string;
    status: string;
    amountPaise: number;
    currency: string;
    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;
    gatewayMethod: string | null;
    utrReference: string | null;
    gatewayFeePaise: number;
    settlementStatus: string;
    settlementReference: string | null;
    settledAt: string | null;
    reconciliationNotes: string | null;
    failureCode: string | null;
    failureReason: string | null;
    capturedAt: string | null;
    refundedPaise: number;
    createdAt: string;
  }>;
  refunds: Array<{
    id: string;
    paymentId: string | null;
    amountPaise: number;
    reason: string;
    status: string;
    razorpayRefundId: string | null;
    initiatorName: string | null;
    processedAt: string | null;
    createdAt: string;
  }>;
  history: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    internalNote: string | null;
    actorType: string;
    actorName: string;
    createdAt: string;
  }>;
  allowedTransitions: OrderStatus[];
  refundedTotalPaise: number;
  remainingRefundablePaise: number;
  permissions: {
    canReadPii: boolean;
    canUpdateStatus: boolean;
    canEditShipping: boolean;
    canRefund: boolean;
    canReadCustomers: boolean;
  };
}

const dtFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function formatStatusName(status: string): string {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function PrintInvoiceButton() {
  return (
    <Button
      type="button"
      variant="primary"
      size="sm"
      onClick={() => window.print()}
    >
      <Printer className="size-4" aria-hidden="true" />
      Print Invoice
    </Button>
  );
}

export function OrderDetailClient({ detail }: { detail: SerializedOrderDetail }) {
  const router = useRouter();
  const { order, customer, items, payments, refunds, history, permissions } =
    detail;

  // Status transition state
  const [nextStatus, setNextStatus] = useState<string>(
    detail.allowedTransitions[0] ?? "",
  );
  const [statusNote, setStatusNote] = useState("");
  const [statusInternalNote, setStatusInternalNote] = useState("");
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusFieldError, setStatusFieldError] = useState<string | undefined>();
  const [isStatusPending, startStatusTransition] = useTransition();

  // Shipping state
  const [courierName, setCourierName] = useState(order.courierName ?? "");
  const [trackingNumber, setTrackingNumber] = useState(
    order.trackingNumber ?? "",
  );
  const [trackingUrl, setTrackingUrl] = useState(order.trackingUrl ?? "");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    order.expectedDeliveryDate ?? "",
  );
  const [shippingErrors, setShippingErrors] = useState<Record<string, string[]>>({});
  const [isShippingPending, startShippingTransition] = useTransition();

  // Notes state
  const [internalNotes, setInternalNotes] = useState(order.internalNotes ?? "");
  const [deliveryNotes, setDeliveryNotes] = useState(order.deliveryNotes ?? "");
  const [isNotesPending, startNotesTransition] = useTransition();

  // Refund state
  const [refundRupees, setRefundRupees] = useState(
    detail.remainingRefundablePaise > 0
      ? String(paiseToRupees(detail.remainingRefundablePaise))
      : "",
  );
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState<string | null>(null);

  const noteRequiredForSelectedStatus =
    nextStatus === "cancelled" ||
    nextStatus === "returned" ||
    nextStatus === "refund_initiated" ||
    (order.status === "cancellation_requested" &&
      nextStatus !== "" &&
      nextStatus !== "cancelled") ||
    (order.status === "return_requested" && nextStatus === "delivered");

  const showRefundPanel =
    permissions.canRefund &&
    (order.status === "cancelled" ||
      order.status === "returned" ||
      (order.status === "refund_initiated" &&
        order.paymentStatus === "partially_refunded")) &&
    (order.paymentStatus === "paid" ||
      order.paymentStatus === "partially_refunded") &&
    detail.remainingRefundablePaise > 0;

  function handleTransitionSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusError(null);
    setStatusFieldError(undefined);

    if (!nextStatus) {
      setStatusError("Select a target status.");
      return;
    }

    if (noteRequiredForSelectedStatus && statusNote.trim().length === 0) {
      setStatusFieldError("Please enter a note for this status change.");
      return;
    }

    startStatusTransition(async () => {
      const res = await transitionAdminOrderStatusAction({
        orderId: order.id,
        toStatus: nextStatus,
        note: statusNote.trim() || undefined,
        internalNote: statusInternalNote.trim() || undefined,
      });
      if (!res.ok) {
        setStatusError(res.error.message);
        setStatusFieldError(res.error.fieldErrors?.note?.[0]);
        toast.error(res.error.message);
        return;
      }
      toast.success(
        `Order ${order.orderNumber} moved to ${formatStatusName(res.data.toStatus)}.`,
      );
      setStatusNote("");
      setStatusInternalNote("");
      router.refresh();
    });
  }

  function handleShippingSubmit(e: React.FormEvent) {
    e.preventDefault();
    setShippingErrors({});

    startShippingTransition(async () => {
      const res = await updateAdminOrderShippingAction({
        orderId: order.id,
        courierName: courierName.trim() || null,
        trackingNumber: trackingNumber.trim() || null,
        trackingUrl: trackingUrl.trim() || null,
        expectedDeliveryDate: expectedDeliveryDate.trim() || null,
      });

      if (!res.ok) {
        setShippingErrors(res.error.fieldErrors ?? {});
        toast.error(res.error.message);
        return;
      }
      toast.success("Shipping details updated.");
      router.refresh();
    });
  }

  function handleNotesSubmit(e: React.FormEvent) {
    e.preventDefault();
    startNotesTransition(async () => {
      const res = await updateAdminOrderNotesAction({
        orderId: order.id,
        internalNotes: internalNotes.trim() || null,
        deliveryNotes: deliveryNotes.trim() || null,
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Order notes saved.");
      router.refresh();
    });
  }

  async function handleRefundConfirm() {
    setRefundError(null);
    const parsedNum = Number(refundRupees);
    if (!Number.isFinite(parsedNum) || parsedNum <= 0) {
      setRefundError("Enter a valid positive refund amount in rupees.");
      throw new Error("Invalid refund amount");
    }
    const amountPaise = rupeesToPaise(parsedNum);
    if (amountPaise > detail.remainingRefundablePaise) {
      setRefundError(
        `Refund cannot exceed ${formatINR(detail.remainingRefundablePaise)}.`,
      );
      throw new Error("Exceeds refundable amount");
    }
    if (refundReason.trim().length < 3) {
      setRefundError("Enter a refund reason (at least 3 characters).");
      throw new Error("Reason required");
    }

    const res = await refundAdminOrderAction({
      orderId: order.id,
      amountPaise,
      reason: refundReason.trim(),
    });

    if (!res.ok) {
      setRefundError(res.error.message);
      toast.error(res.error.message);
      throw new Error(res.error.message);
    }

    toast.success(
      `Refund of ${formatINR(res.data.amountPaise)} recorded (${res.data.refundStatus}).`,
    );
    setRefundReason("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Orders", href: "/admin/orders" },
          { label: order.orderNumber },
        ]}
      />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl text-ink-900">
              Order {order.orderNumber}
            </h1>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
            <Badge variant="outline" className="uppercase">
              {order.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}
            </Badge>
          </div>
          <p className="text-sm text-ink-600 tabular-nums">
            Placed on {dtFormatter.format(new Date(order.placedAt))}
            {order.deliveredAt
              ? ` · Delivered ${dtFormatter.format(new Date(order.deliveredAt))}`
              : ""}
            {order.cancelledAt
              ? ` · Cancelled ${dtFormatter.format(new Date(order.cancelledAt))}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/orders">
              <ArrowLeft className="size-4" aria-hidden="true" />
              All Orders
            </Link>
          </Button>
          <Button asChild variant="primary" size="sm">
            <Link href={`/admin/orders/${order.id}/invoice`}>
              <Printer className="size-4" aria-hidden="true" />
              View Invoice
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        {/* Left column */}
        <div className="space-y-6">
          <FormSection
            title="Order Items"
            description={`${items.length} line item(s) with price snapshots at checkout`}
          >
            <div className="divide-y divide-beige-300">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-ink-900">
                      {item.productName}
                    </p>
                    <p className="text-xs text-ink-600">
                      Variant: {item.variantName} · SKU: {item.sku}
                      {item.sellerName ? ` · Seller: ${item.sellerName}` : ""}
                    </p>
                    <p className="text-xs text-ink-600 tabular-nums">
                      Unit: {formatINR(item.unitPricePaise)} × {item.quantity}
                      {item.lineDiscountPaise > 0
                        ? ` · Coupon discount: -${formatINR(item.lineDiscountPaise)}`
                        : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <Price pricePaise={item.lineTotalPaise} size="sm" />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 border-t border-beige-300 pt-3 text-sm tabular-nums">
              <div className="flex justify-between text-ink-600">
                <span>Items Subtotal</span>
                <span>{formatINR(order.itemsSubtotalPaise)}</span>
              </div>
              {order.discountPaise > 0 ? (
                <div className="flex justify-between text-forest-700">
                  <span>
                    Discount
                    {order.couponCode ? ` (${order.couponCode})` : ""}
                  </span>
                  <span>-{formatINR(order.discountPaise)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-ink-600">
                <span>Shipping</span>
                <span>
                  {order.shippingPaise === 0
                    ? "Free"
                    : formatINR(order.shippingPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-beige-300 pt-2 font-semibold text-ink-900">
                <span>Order Total</span>
                <span>{formatINR(order.totalPaise)}</span>
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Payments & Refunds"
            description="Gateway payment attempts and recorded refunds"
          >
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
                  Payment Attempts
                </h3>
                {payments.length === 0 ? (
                  <p className="text-sm text-ink-600">
                    No gateway payment attempts recorded (
                    {order.paymentMethod === "cod"
                      ? "Cash on Delivery"
                      : "Pending"}
                    ).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {payments.map((p) => (
                      <PaymentReconcileCard
                        key={p.id}
                        orderId={order.id}
                        payment={p}
                        canReconcile={
                          permissions.canUpdateStatus || permissions.canRefund
                        }
                        onReconciled={() => router.refresh()}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-beige-300 pt-3">
                <h3 className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
                  Refunds
                </h3>
                {refunds.length === 0 ? (
                  <p className="text-sm text-ink-600">
                    No refunds recorded for this order.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {refunds.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <StatusBadge status={r.status} />
                            <span className="font-semibold text-ink-900 tabular-nums">
                              {formatINR(r.amountPaise)}
                            </span>
                          </div>
                          <span className="text-ink-500 tabular-nums">
                            {dtFormatter.format(new Date(r.createdAt))}
                          </span>
                        </div>
                        <p className="mt-1 text-ink-700">Reason: {r.reason}</p>
                        <p className="mt-0.5 text-ink-500">
                          {r.razorpayRefundId
                            ? `Razorpay Refund ID: ${r.razorpayRefundId}`
                            : "Manual / Offline refund"}
                          {r.initiatorName
                            ? ` · Initiated by ${r.initiatorName}`
                            : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Order Timeline & History"
            description="Every status transition and shipping update with actor accountability"
          >
            {history.length === 0 ? (
              <p className="text-sm text-ink-600">No history entries yet.</p>
            ) : (
              <ol className="space-y-3 border-l-2 border-beige-300 pl-4">
                {history.map((h) => (
                  <li key={h.id} className="relative space-y-1">
                    <span
                      className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-forest-700"
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {h.fromStatus && h.fromStatus !== h.toStatus ? (
                          <span className="text-xs text-ink-500">
                            {formatStatusName(h.fromStatus)} →
                          </span>
                        ) : null}
                        <StatusBadge status={h.toStatus} />
                        <span className="text-xs font-medium text-ink-700">
                          by {h.actorName} ({h.actorType})
                        </span>
                      </div>
                      <span className="text-xs text-ink-500 tabular-nums">
                        {dtFormatter.format(new Date(h.createdAt))}
                      </span>
                    </div>
                    {h.note ? (
                      <p className="text-sm text-ink-800">{h.note}</p>
                    ) : null}
                    {h.internalNote ? (
                      <p className="rounded bg-beige-200/70 px-2.5 py-1 text-xs text-ink-700">
                        <strong className="font-semibold">Internal note:</strong>{" "}
                        {h.internalNote}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </FormSection>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <FormSection
            title="Customer & Shipping Address"
            description={
              permissions.canReadPii
                ? "Full contact and delivery snapshot"
                : "PII masked (requires customers.read_pii)"
            }
          >
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-semibold text-ink-900">
                  {customer && permissions.canReadCustomers ? (
                    <Link
                      href={`/admin/customers/${customer.id}`}
                      className="text-forest-700 hover:underline underline-offset-4"
                    >
                      {order.contactName}
                    </Link>
                  ) : (
                    order.contactName
                  )}
                </p>
                <p className="text-xs text-ink-600">{order.contactEmail}</p>
                <p className="text-xs text-ink-600 tabular-nums">
                  {order.contactPhone}
                </p>
              </div>

              <div className="rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 text-xs leading-relaxed text-ink-700">
                <p className="font-semibold text-ink-900">
                  {order.shippingAddress.label} · {order.shippingAddress.fullName}
                </p>
                <p>{order.shippingAddress.line1}</p>
                {order.shippingAddress.line2 ? (
                  <p>{order.shippingAddress.line2}</p>
                ) : null}
                {order.shippingAddress.landmark ? (
                  <p>Landmark: {order.shippingAddress.landmark}</p>
                ) : null}
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.district},{" "}
                  {order.shippingAddress.state} –{" "}
                  <span className="tabular-nums">
                    {order.shippingAddress.pincode}
                  </span>
                </p>
                <p className="mt-1 tabular-nums">
                  Phone: {order.shippingAddress.phone}
                </p>
              </div>

              {order.deliveryInstructions ? (
                <div className="rounded-[var(--radius-sm)] border border-beige-300 bg-terracotta-50 p-2.5 text-xs text-ink-800">
                  <strong className="font-semibold">
                    Customer delivery instructions:
                  </strong>{" "}
                  {order.deliveryInstructions}
                </div>
              ) : null}
            </div>
          </FormSection>

          {/* Status Changer */}
          {permissions.canUpdateStatus ? (
            <FormSection
              title="Update Status"
              description="Only valid next staff transitions are offered"
            >
              {detail.allowedTransitions.length === 0 ? (
                <p className="text-sm text-ink-600">
                  No staff status transitions are available from{" "}
                  <strong>{formatStatusName(order.status)}</strong>.
                </p>
              ) : (
                <form onSubmit={handleTransitionSubmit} className="space-y-3">
                  {statusError ? (
                    <div
                      role="alert"
                      className="rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100 px-3 py-2 text-xs font-medium text-danger-600"
                    >
                      {statusError}
                    </div>
                  ) : null}

                  <Field id="next-order-status" label="Next Status" required>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-forest-700"
                    >
                      {detail.allowedTransitions.map((target) => {
                        const isRejectCancel =
                          order.status === "cancellation_requested" &&
                          target !== "cancelled";
                        const isRejectReturn =
                          order.status === "return_requested" &&
                          target === "delivered";
                        const label = isRejectCancel
                          ? `Reject cancellation → ${formatStatusName(target)}`
                          : isRejectReturn
                            ? `Reject return → ${formatStatusName(target)}`
                            : formatStatusName(target);
                        return (
                          <option key={target} value={target}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </Field>

                  <Field
                    id="status-customer-note"
                    label="Status Note (visible to customer)"
                    required={noteRequiredForSelectedStatus}
                    hint={
                      noteRequiredForSelectedStatus
                        ? "Required for cancellation, return, refund, or request rejection."
                        : "Optional message shown on customer order timeline."
                    }
                    error={statusFieldError}
                  >
                    <Textarea
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Reason or update for the customer..."
                      rows={2}
                    />
                  </Field>

                  <Field
                    id="status-internal-note"
                    label="Internal Staff Note"
                    hint="Staff only, never shown to customer."
                  >
                    <Textarea
                      value={statusInternalNote}
                      onChange={(e) => setStatusInternalNote(e.target.value)}
                      placeholder="Internal operations note..."
                      rows={2}
                    />
                  </Field>

                  <Button
                    type="submit"
                    className="w-full"
                    loading={isStatusPending}
                  >
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    Update Status
                  </Button>
                </form>
              )}
            </FormSection>
          ) : null}

          {/* Shipping Card */}
          <FormSection
            title="Shipping & Tracking"
            description="Saving records a 'Shipping details updated' timeline entry"
          >
            <form onSubmit={handleShippingSubmit} className="space-y-3">
              <Field
                id="courier-name"
                label="Courier Name"
                error={shippingErrors.courierName?.[0]}
              >
                <Input
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  disabled={!permissions.canEditShipping}
                  placeholder="e.g. India Post, Delhivery"
                />
              </Field>

              <Field
                id="tracking-number"
                label="Tracking Number"
                error={shippingErrors.trackingNumber?.[0]}
              >
                <Input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  disabled={!permissions.canEditShipping}
                  placeholder="Tracking / AWB code"
                />
              </Field>

              <Field
                id="tracking-url"
                label="Tracking URL"
                error={shippingErrors.trackingUrl?.[0]}
              >
                <Input
                  type="url"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  disabled={!permissions.canEditShipping}
                  placeholder="https://..."
                />
              </Field>

              {order.trackingUrl ? (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-forest-700 hover:underline underline-offset-4"
                >
                  Open tracking link
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : null}

              <Field
                id="expected-delivery-date"
                label="Expected Delivery Date"
                error={shippingErrors.expectedDeliveryDate?.[0]}
              >
                <Input
                  type="date"
                  value={expectedDeliveryDate}
                  onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  disabled={!permissions.canEditShipping}
                />
              </Field>

              {permissions.canEditShipping ? (
                <Button
                  type="submit"
                  variant="secondary"
                  className="w-full"
                  loading={isShippingPending}
                >
                  <Truck className="size-4" aria-hidden="true" />
                  Save Shipping Details
                </Button>
              ) : null}
            </form>
          </FormSection>

          {/* Notes Panel */}
          <FormSection
            title="Order Notes"
            description="Keep staff-only remarks separate from customer-visible delivery notes"
          >
            <form onSubmit={handleNotesSubmit} className="space-y-3">
              <Field
                id="order-internal-notes"
                label="Internal Notes (Staff Only)"
                hint="Visible only to admin & operations staff."
              >
                <Textarea
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  disabled={!permissions.canUpdateStatus}
                  rows={3}
                  placeholder="Packing remarks, verification checks..."
                />
              </Field>

              <Field
                id="order-delivery-notes"
                label="Delivery Notes (Customer Visible)"
                hint="Displayed on the customer's order tracking page."
              >
                <Textarea
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  disabled={!permissions.canUpdateStatus}
                  rows={3}
                  placeholder="Gate drop-off details, dispatch message..."
                />
              </Field>

              {permissions.canUpdateStatus ? (
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full"
                  loading={isNotesPending}
                >
                  Save Notes
                </Button>
              ) : null}
            </form>
          </FormSection>

          {/* Refund Panel */}
          {showRefundPanel ? (
            <FormSection
              title="Issue Refund"
              description={
                order.paymentMethod === "razorpay"
                  ? "Processes via Razorpay Refund API (or offline fallback if online payments are off)"
                  : "Records a manual COD / offline refund"
              }
            >
              <div className="space-y-3">
                <div className="space-y-1 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-ink-600">Order Total</span>
                    <span className="font-semibold text-ink-900">
                      {formatINR(order.totalPaise)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-600">Already Refunded</span>
                    <span>{formatINR(detail.refundedTotalPaise)}</span>
                  </div>
                  <div className="flex justify-between border-t border-beige-300 pt-1 font-semibold text-forest-700">
                    <span>Remaining Refundable</span>
                    <span>{formatINR(detail.remainingRefundablePaise)}</span>
                  </div>
                </div>

                {refundError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100 px-3 py-2 text-xs text-danger-600"
                  >
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>{refundError}</span>
                  </div>
                ) : null}

                <Field
                  id="refund-amount-rupees"
                  label="Refund Amount (₹)"
                  required
                  hint={`Maximum ${formatINR(detail.remainingRefundablePaise)}`}
                >
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={refundRupees}
                    onChange={(e) => setRefundRupees(e.target.value)}
                  />
                </Field>

                <Field
                  id="refund-reason"
                  label="Refund Reason"
                  required
                >
                  <Textarea
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    rows={2}
                    placeholder="Reason for full or partial refund..."
                  />
                </Field>

                <ConfirmDialog
                  trigger={
                    <Button type="button" variant="destructive" className="w-full">
                      <RotateCcw className="size-4" aria-hidden="true" />
                      Process Refund
                    </Button>
                  }
                  title="Confirm order refund?"
                  description={`This will record a refund of ₹${refundRupees || "0"} on order ${order.orderNumber}${
                    order.paymentMethod === "razorpay"
                      ? " and call Razorpay when online payments are configured"
                      : " as a manual COD refund"
                  }. This action is audited and cannot be undone.`}
                  confirmLabel="Confirm Refund"
                  destructive
                  onConfirm={handleRefundConfirm}
                />
              </div>
            </FormSection>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const SETTLEMENT_BADGE_TONE: Record<string, string> = {
  unsettled: "bg-beige-200 text-ink-700",
  settled: "bg-forest-100 text-forest-800",
  reconciled: "bg-forest-700 text-cream-50",
  mismatch: "bg-danger-100 text-danger-700",
};

function PaymentReconcileCard({
  orderId,
  payment,
  canReconcile,
  onReconciled,
}: {
  orderId: string;
  payment: SerializedOrderDetail["payments"][number];
  canReconcile: boolean;
  onReconciled: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [utrReference, setUtrReference] = useState(payment.utrReference ?? "");
  const [gatewayMethod, setGatewayMethod] = useState(
    payment.gatewayMethod ?? "",
  );
  const [settlementStatus, setSettlementStatus] = useState<
    (typeof SETTLEMENT_STATUS_VALUES)[number]
  >(
    (SETTLEMENT_STATUS_VALUES as readonly string[]).includes(
      payment.settlementStatus,
    )
      ? (payment.settlementStatus as (typeof SETTLEMENT_STATUS_VALUES)[number])
      : "unsettled",
  );
  const [settlementReference, setSettlementReference] = useState(
    payment.settlementReference ?? "",
  );
  const [gatewayFeeRupees, setGatewayFeeRupees] = useState(
    payment.gatewayFeePaise > 0
      ? String(paiseToRupees(payment.gatewayFeePaise))
      : "",
  );
  const [reconciliationNotes, setReconciliationNotes] = useState(
    payment.reconciliationNotes ?? "",
  );

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const feePaise =
      gatewayFeeRupees.trim().length > 0
        ? rupeesToPaise(Number(gatewayFeeRupees))
        : 0;
    if (Number.isNaN(feePaise) || feePaise < 0) {
      toast.error("Gateway fee must be a valid non-negative rupee amount.");
      return;
    }

    startTransition(async () => {
      const res = await reconcileAdminPaymentAction({
        orderId,
        paymentId: payment.id,
        utrReference: utrReference.trim() || null,
        gatewayMethod: gatewayMethod.trim() || null,
        settlementStatus,
        settlementReference: settlementReference.trim() || null,
        gatewayFeePaise: feePaise,
        reconciliationNotes: reconciliationNotes.trim() || null,
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Payment UTR and settlement details updated.");
      setEditing(false);
      onReconciled();
    });
  }

  return (
    <div className="rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={payment.status} />
          <span className="font-semibold text-ink-900 tabular-nums">
            {formatINR(payment.amountPaise)}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
              SETTLEMENT_BADGE_TONE[payment.settlementStatus] ??
              SETTLEMENT_BADGE_TONE.unsettled
            }`}
          >
            {payment.settlementStatus}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-ink-500 tabular-nums">
            {dtFormatter.format(new Date(payment.createdAt))}
          </span>
          {canReconcile ? (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="font-medium text-forest-700 hover:underline"
            >
              {editing ? "Close" : "Reconcile UTR"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-1.5 space-y-0.5 text-ink-600">
        {payment.gatewayMethod ? (
          <p>
            Method: <span className="uppercase">{payment.gatewayMethod}</span>
          </p>
        ) : null}
        {payment.razorpayOrderId ? (
          <p>Gateway Order: {payment.razorpayOrderId}</p>
        ) : null}
        {payment.razorpayPaymentId ? (
          <p>Gateway Payment: {payment.razorpayPaymentId}</p>
        ) : null}
        {payment.utrReference ? (
          <p className="font-mono text-ink-900">
            Bank UTR: {payment.utrReference}
          </p>
        ) : null}
        {payment.settlementReference ? (
          <p className="font-mono text-ink-800">
            Settlement Batch: {payment.settlementReference}
          </p>
        ) : null}
        {payment.gatewayFeePaise > 0 ? (
          <p className="tabular-nums">
            Gateway Fee: {formatINR(payment.gatewayFeePaise)}
          </p>
        ) : null}
        {payment.settledAt ? (
          <p className="tabular-nums">
            Settled At: {dtFormatter.format(new Date(payment.settledAt))}
          </p>
        ) : null}
        {payment.reconciliationNotes ? (
          <p>Note: {payment.reconciliationNotes}</p>
        ) : null}
        {payment.refundedPaise > 0 ? (
          <p className="tabular-nums">
            Refunded on payment: {formatINR(payment.refundedPaise)}
          </p>
        ) : null}
        {payment.failureReason ? (
          <p className="text-danger-600">Failure: {payment.failureReason}</p>
        ) : null}
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="mt-3 grid gap-2 border-t border-beige-300 pt-3 sm:grid-cols-2"
        >
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-ink-700">
              Bank / UPI UTR Reference
            </label>
            <Input
              value={utrReference}
              onChange={(e) => setUtrReference(e.target.value)}
              placeholder="e.g. 432198765432"
              className="h-8 text-xs font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-ink-700">
              Gateway Method
            </label>
            <Input
              value={gatewayMethod}
              onChange={(e) => setGatewayMethod(e.target.value)}
              placeholder="upi / card / netbanking"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-ink-700">
              Settlement Status
            </label>
            <select
              value={settlementStatus}
              onChange={(e) =>
                setSettlementStatus(
                  e.target.value as (typeof SETTLEMENT_STATUS_VALUES)[number],
                )
              }
              className="h-8 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-2 text-xs text-ink-900"
            >
              {SETTLEMENT_STATUS_VALUES.map((st) => (
                <option key={st} value={st}>
                  {formatStatusName(st)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-ink-700">
              Settlement Batch ID
            </label>
            <Input
              value={settlementReference}
              onChange={(e) => setSettlementReference(e.target.value)}
              placeholder="settle_..."
              className="h-8 text-xs font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-ink-700">
              Gateway Fee (₹)
            </label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={gatewayFeeRupees}
              onChange={(e) => setGatewayFeeRupees(e.target.value)}
              placeholder="0.00"
              className="h-8 text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-medium text-ink-700">
              Reconciliation Notes
            </label>
            <Input
              value={reconciliationNotes}
              onChange={(e) => setReconciliationNotes(e.target.value)}
              placeholder="Payout verification remarks..."
              className="h-8 text-xs"
            />
          </div>
          <div className="flex items-center justify-end gap-2 sm:col-span-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary" disabled={isPending}>
              {isPending ? "Saving..." : "Save Reconciliation"}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
