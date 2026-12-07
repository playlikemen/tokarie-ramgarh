"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  MapPin,
  ShieldBan,
  ShieldCheck,
  ShoppingBag,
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
import { formatINR } from "@/lib/money";
import {
  generateCustomerResetLinkAction,
  setCustomerStatusAction,
} from "@/server/actions/admin/customers";

export interface SerializedCustomerDetail {
  customer: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    phone: string | null;
    status: "active" | "suspended";
    createdAt: string;
    isStaff: boolean;
  };
  stats: {
    orderCount: number;
    totalOrderCount: number;
    totalSpendPaise: number;
    lastOrderAt: string | null;
  };
  addresses: Array<{
    id: string;
    label: string;
    fullName: string;
    phone: string;
    line1: string;
    line2: string | null;
    landmark: string | null;
    city: string;
    district: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentMethod: "cod" | "razorpay";
    paymentStatus: string;
    totalPaise: number;
    placedAt: string;
  }>;
  permissions: {
    canReadPii: boolean;
    canManageStatus: boolean;
    canReadOrders: boolean;
  };
}

const dtFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export function CustomerDetailClient({
  detail,
}: {
  detail: SerializedCustomerDetail;
}) {
  const router = useRouter();
  const { customer, stats, addresses, orders, permissions } = detail;

  const [statusReason, setStatusReason] = useState("");
  const [resetLinkData, setResetLinkData] = useState<{
    resetUrl: string;
    expiresAt: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [isResetPending, startResetTransition] = useTransition();

  async function handleStatusToggle() {
    const targetStatus =
      customer.status === "active" ? "suspended" : "active";
    const res = await setCustomerStatusAction({
      customerId: customer.id,
      status: targetStatus,
      reason: statusReason.trim() || undefined,
    });
    if (!res.ok) {
      toast.error(res.error.message);
      throw new Error(res.error.message);
    }
    toast.success(
      targetStatus === "suspended"
        ? `Customer suspended (${res.data.sessionsRevoked} session(s) revoked).`
        : "Customer reactivated.",
    );
    setStatusReason("");
    router.refresh();
  }

  function handleGenerateResetLink() {
    startResetTransition(async () => {
      const res = await generateCustomerResetLinkAction({
        customerId: customer.id,
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      setResetLinkData({
        resetUrl: res.data.resetUrl,
        expiresAt: res.data.expiresAt,
      });
      setCopied(false);
      toast.success("Single-use password reset link generated (valid 1 hour).");
    });
  }

  async function copyResetLink() {
    if (!resetLinkData) return;
    await navigator.clipboard.writeText(resetLinkData.resetUrl);
    setCopied(true);
    toast.success("Reset link copied to clipboard.");
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Customers", href: "/admin/customers" },
          { label: customer.name },
        ]}
      />

      {/* Customer Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl text-ink-900">
              {customer.name}
            </h1>
            <StatusBadge status={customer.status} />
            {customer.emailVerified ? (
              <Badge variant="verified">Email Verified</Badge>
            ) : null}
            {customer.isStaff ? <Badge variant="info">Staff</Badge> : null}
          </div>
          <p className="text-sm text-ink-700">
            {customer.email} · {customer.phone ?? "No phone"}
          </p>
          <p className="text-xs text-ink-500 tabular-nums">
            Member since {dtFormatter.format(new Date(customer.createdAt))}
            {!permissions.canReadPii
              ? " · PII masked (requires customers.read_pii)"
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/customers">
              <ArrowLeft className="size-4" aria-hidden="true" />
              All Customers
            </Link>
          </Button>
          {permissions.canReadOrders ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/admin/orders?customerId=${customer.id}`}>
                <ShoppingBag className="size-4" aria-hidden="true" />
                View Orders
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Stat summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-600">
            Orders (Non-cancelled)
          </p>
          <p className="mt-1 font-display text-2xl text-ink-900 tabular-nums">
            {stats.orderCount}
          </p>
          <p className="text-xs text-ink-500 tabular-nums">
            {stats.totalOrderCount} total placed
          </p>
        </div>

        <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-600">
            Total Spend (Non-cancelled)
          </p>
          <p className="mt-1 font-display text-2xl text-ink-900 tabular-nums">
            {formatINR(stats.totalSpendPaise)}
          </p>
        </div>

        <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-600">Last Order</p>
          <p className="mt-1 font-display text-lg text-ink-900 tabular-nums">
            {stats.lastOrderAt
              ? dtFormatter.format(new Date(stats.lastOrderAt))
              : "No orders yet"}
          </p>
        </div>
      </div>

      {/* Account Controls */}
      {permissions.canManageStatus ? (
        <FormSection
          title="Account Controls"
          description="Suspend/reactivate access or generate a single-use password reset link"
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4">
              <h3 className="font-semibold text-ink-900">
                {customer.status === "active"
                  ? "Suspend Customer Account"
                  : "Reactivate Customer Account"}
              </h3>
              <p className="text-xs text-ink-600">
                {customer.status === "active"
                  ? "Revokes all active sessions immediately and blocks sign-in."
                  : "Restores sign-in and checkout access for this customer."}
              </p>
              <Field id="customer-status-reason" label="Audit Reason (optional)">
                <Input
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="Reason recorded in audit log..."
                />
              </Field>
              <ConfirmDialog
                trigger={
                  <Button
                    type="button"
                    variant={
                      customer.status === "active" ? "destructive" : "primary"
                    }
                    size="sm"
                  >
                    {customer.status === "active" ? (
                      <>
                        <ShieldBan className="size-4" aria-hidden="true" />
                        Suspend Customer
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="size-4" aria-hidden="true" />
                        Reactivate Customer
                      </>
                    )}
                  </Button>
                }
                title={
                  customer.status === "active"
                    ? "Suspend this customer?"
                    : "Reactivate this customer?"
                }
                description={
                  customer.status === "active"
                    ? "Suspending this customer will immediately revoke all active user sessions and prevent them from signing in until reactivated."
                    : "This customer will be allowed to sign in and place orders again."
                }
                confirmLabel={
                  customer.status === "active"
                    ? "Suspend & Revoke Sessions"
                    : "Reactivate Account"
                }
                destructive={customer.status === "active"}
                onConfirm={handleStatusToggle}
              />
            </div>

            <div className="space-y-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4">
              <h3 className="font-semibold text-ink-900">
                Password Reset Link
              </h3>
              <p className="text-xs text-ink-600">
                Generates a single-use reset link valid for 1 hour (helpful when
                email delivery is disabled or customer cannot find their email).
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={isResetPending}
                onClick={handleGenerateResetLink}
              >
                <KeyRound className="size-4" aria-hidden="true" />
                Generate Password Reset Link
              </Button>

              {resetLinkData ? (
                <div className="space-y-2 rounded-[var(--radius-sm)] border border-forest-600/30 bg-forest-100/50 p-3 text-xs">
                  <p className="font-semibold text-forest-800">
                    One-time Reset Link (expires{" "}
                    {dtFormatter.format(new Date(resetLinkData.expiresAt))})
                  </p>
                  <p className="break-all rounded border border-beige-300 bg-cream-50 p-2 font-mono text-[11px] text-ink-900">
                    {resetLinkData.resetUrl}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={copyResetLink}
                  >
                    {copied ? (
                      <>
                        <Check className="size-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        Copy Reset Link
                      </>
                    )}
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </FormSection>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <FormSection
          title="Saved Addresses"
          description={
            permissions.canReadPii
              ? `${addresses.length} saved address(es)`
              : "Street lines and phones masked without customers.read_pii"
          }
        >
          {addresses.length === 0 ? (
            <p className="text-sm text-ink-600">No saved addresses.</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 text-xs leading-relaxed text-ink-700"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink-900">
                      <MapPin className="size-3.5 text-forest-700" aria-hidden="true" />
                      {addr.label} · {addr.fullName}
                    </span>
                    {addr.isDefault ? (
                      <Badge variant="success">Default</Badge>
                    ) : null}
                  </div>
                  <p>{addr.line1}</p>
                  {addr.line2 ? <p>{addr.line2}</p> : null}
                  {addr.landmark ? <p>Landmark: {addr.landmark}</p> : null}
                  <p>
                    {addr.city}, {addr.district}, {addr.state} –{" "}
                    <span className="tabular-nums">{addr.pincode}</span>
                  </p>
                  <p className="mt-1 tabular-nums">Phone: {addr.phone}</p>
                </div>
              ))}
            </div>
          )}
        </FormSection>

        <FormSection
          title="Recent Orders"
          description={`${orders.length} order(s) shown`}
        >
          {orders.length === 0 ? (
            <p className="text-sm text-ink-600">
              This customer has not placed any orders yet.
            </p>
          ) : (
            <div className="divide-y divide-beige-300">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="space-y-1">
                    {permissions.canReadOrders ? (
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="font-semibold text-forest-700 hover:underline underline-offset-4"
                      >
                        {ord.orderNumber}
                      </Link>
                    ) : (
                      <span className="font-semibold text-ink-900">
                        {ord.orderNumber}
                      </span>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={ord.status} />
                      <StatusBadge status={ord.paymentStatus} />
                    </div>
                    <p className="text-xs text-ink-500 tabular-nums">
                      {dtFormatter.format(new Date(ord.placedAt))}
                    </p>
                  </div>
                  <Price pricePaise={ord.totalPaise} size="sm" />
                </div>
              ))}
            </div>
          )}
        </FormSection>
      </div>
    </div>
  );
}
