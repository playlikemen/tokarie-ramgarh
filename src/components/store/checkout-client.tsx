"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useState } from "react";
import {
  AlertTriangle,
  Banknote,
  CreditCard,
  MapPin,
  Pencil,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { Price } from "@/components/shared/price";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/money";
import { SAMPLE_SERVICEABLE_PINCODES } from "@/lib/ramgarh-pincodes";
import { cn } from "@/lib/utils";
import {
  markRazorpayFailedClientAction,
  placeOrderAction,
  quoteCheckoutAction,
  retryRazorpayPaymentAction,
  saveCheckoutAddressAction,
  switchOrderToCodAction,
  updateCheckoutAddressAction,
  verifyRazorpayPaymentAction,
} from "@/server/actions/checkout";
import type { SavedAddressItem } from "@/server/services/addresses";
import type { QuoteResult } from "@/server/services/pricing";
import { setCartCount } from "./cart-store";
import { OrderSummary } from "./order-summary";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: (resp: { error?: { code?: string; description?: string } }) => void) => void;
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
    method?: { upi?: boolean; card?: boolean; netbanking?: boolean; wallet?: boolean };
    theme: { color: string };
    handler: (resp: RazorpaySuccessResponse) => void;
    modal?: { ondismiss?: () => void };
  }) => RazorpayCheckoutInstance;
}

interface CheckoutClientProps {
  initialAddresses: SavedAddressItem[];
  initialQuote: QuoteResult;
  buyNow: { variantId: string; quantity: number } | null;
  onlinePaymentsEnabled: boolean;
  codEnabled: boolean;
}

export function CheckoutClient({
  initialAddresses,
  initialQuote,
  buyNow,
  onlinePaymentsEnabled,
  codEnabled,
}: CheckoutClientProps) {
  const router = useRouter();
  const [addresses, setAddresses] = useState<SavedAddressItem[]>(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    initialAddresses.find((a) => a.isDefault)?.id ?? initialAddresses[0]?.id ?? "",
  );
  const [showNewAddressForm, setShowNewAddressForm] = useState(
    initialAddresses.length === 0,
  );
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [pinStatusHint, setPinStatusHint] = useState<{
    message: string;
    serviceable: boolean;
  } | null>(null);
  const [quote, setQuote] = useState<QuoteResult>(initialQuote);
  const [couponInput, setCouponInput] = useState(initialQuote.coupon?.code ?? "");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay">(
    codEnabled ? "cod" : "razorpay",
  );
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [placing, setPlacing] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [failedOrder, setFailedOrder] = useState<{
    orderId: string;
    orderNumber: string;
    reason: string;
  } | null>(null);

  // New address fields
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrFullName, setAddrFullName] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrLine2, setAddrLine2] = useState("");
  const [addrLandmark, setAddrLandmark] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrDistrict, setAddrDistrict] = useState("Ramgarh");
  const [addrState, setAddrState] = useState("Jharkhand");
  const [addrPincode, setAddrPincode] = useState("");
  const [addrErrors, setAddrErrors] = useState<Record<string, string[]>>({});

  async function refreshQuote(pincode?: string | null, nextCoupon?: string | null) {
    const res = await quoteCheckoutAction({
      pincode: pincode ?? null,
      couponCode: nextCoupon !== undefined ? nextCoupon : quote.coupon?.code ?? null,
      buyNow,
    });
    if (res.ok) {
      setQuote(res.data);
    }
  }

  function handleSelectAddress(addr: SavedAddressItem) {
    setSelectedAddressId(addr.id);
    void refreshQuote(addr.pincode);
  }

  function resetAddressForm() {
    setEditingAddressId(null);
    setPinStatusHint(null);
    setAddrErrors({});
    setAddrLabel("Home");
    setAddrFullName("");
    setAddrPhone("");
    setAddrLine1("");
    setAddrLine2("");
    setAddrLandmark("");
    setAddrCity("");
    setAddrDistrict("Ramgarh");
    setAddrState("Jharkhand");
    setAddrPincode("");
  }

  function startEditCheckoutAddress(addr: SavedAddressItem) {
    setEditingAddressId(addr.id);
    setPinStatusHint(null);
    setAddrErrors({});
    setAddrLabel(addr.label);
    setAddrFullName(addr.fullName);
    setAddrPhone(addr.phone);
    setAddrLine1(addr.line1);
    setAddrLine2(addr.line2 ?? "");
    setAddrLandmark(addr.landmark ?? "");
    setAddrCity(addr.city);
    setAddrDistrict(addr.district);
    setAddrState(addr.state);
    setAddrPincode(addr.pincode);
    setShowNewAddressForm(true);
  }

  async function handleCheckoutPincodeChange(raw: string) {
    const clean = raw.replace(/\D/g, "").slice(0, 6);
    setAddrPincode(clean);
    if (clean.length < 6) {
      setPinStatusHint(null);
      return;
    }
    try {
      const resp = await fetch(`/api/pincode?pincode=${encodeURIComponent(clean)}`);
      const json = (await resp.json()) as {
        ok: boolean;
        data?: {
          serviceable: boolean;
          areaName: string | null;
          district: string | null;
          state: string | null;
          message: string;
        };
      };
      if (resp.ok && json.ok && json.data) {
        if (json.data.areaName) setAddrCity(json.data.areaName);
        if (json.data.district) setAddrDistrict(json.data.district);
        if (json.data.state) setAddrState(json.data.state);
        setPinStatusHint({
          message: json.data.message,
          serviceable: json.data.serviceable,
        });
      }
    } catch {
      // ignore offline
    }
  }

  async function handleSaveNewAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingAddress(true);
    setAddrErrors({});

    const payload = {
      label: addrLabel,
      fullName: addrFullName,
      phone: addrPhone,
      line1: addrLine1,
      line2: addrLine2,
      landmark: addrLandmark,
      city: addrCity,
      district: addrDistrict,
      state: addrState,
      pincode: addrPincode,
      isDefault: editingAddressId ? addresses.find((a) => a.id === editingAddressId)?.isDefault ?? false : addresses.length === 0,
    };

    const res = editingAddressId
      ? await updateCheckoutAddressAction({ addressId: editingAddressId, ...payload })
      : await saveCheckoutAddressAction(payload);

    setSavingAddress(false);

    if (!res.ok) {
      setAddrErrors(res.error.fieldErrors ?? {});
      toast.error(res.error.message);
      return;
    }

    const updated = editingAddressId
      ? addresses.map((a) => (a.id === res.data.id ? res.data : a))
      : [res.data, ...addresses];
    setAddresses(updated);
    setSelectedAddressId(res.data.id);
    setShowNewAddressForm(false);
    const wasEditing = Boolean(editingAddressId);
    resetAddressForm();
    toast.success(wasEditing ? "Shipping address updated" : "Shipping address saved");
    await refreshQuote(res.data.pincode);
  }

  function openRazorpayGateway(params: {
    orderId: string;
    orderNumber: string;
    gateway: {
      keyId: string;
      razorpayOrderId: string;
      amountPaise: number;
      currency: string;
      prefill: { name: string; email: string; contact: string };
    };
  }) {
    const rzConstructor = (window as unknown as RazorpayWindow).Razorpay;
    if (!rzConstructor) {
      toast.error("Payment gateway script is still loading. Please retry.");
      setFailedOrder({
        orderId: params.orderId,
        orderNumber: params.orderNumber,
        reason: "Payment popup failed to initialize.",
      });
      return;
    }

    const rzp = new rzConstructor({
      key: params.gateway.keyId,
      amount: params.gateway.amountPaise,
      currency: params.gateway.currency,
      name: "Ramgarh की Tokrie",
      description: `Order ${params.orderNumber}`,
      order_id: params.gateway.razorpayOrderId,
      prefill: params.gateway.prefill,
      method: { upi: true, card: true, netbanking: true, wallet: false },
      theme: { color: "#1A4D3E" },
      handler: async (resp) => {
        const verifyRes = await verifyRazorpayPaymentAction({
          orderId: params.orderId,
          razorpayOrderId: resp.razorpay_order_id,
          razorpayPaymentId: resp.razorpay_payment_id,
          razorpaySignature: resp.razorpay_signature,
        });
        if (!verifyRes.ok) {
          setFailedOrder({
            orderId: params.orderId,
            orderNumber: params.orderNumber,
            reason: verifyRes.error.message,
          });
          return;
        }
        if (verifyRes.data.refundPending) {
          toast.warning(
            "This order can no longer accept payment. Your payment will be refunded.",
          );
        }
        router.push(
          `/checkout/success?order=${encodeURIComponent(params.orderNumber)}`,
        );
      },
      modal: {
        ondismiss: async () => {
          await markRazorpayFailedClientAction({
            orderId: params.orderId,
            razorpayOrderId: params.gateway.razorpayOrderId,
            failureCode: "DISMISSED",
            failureReason: "Payment popup dismissed before completion.",
          });
          setFailedOrder({
            orderId: params.orderId,
            orderNumber: params.orderNumber,
            reason: "Payment wasn't completed.",
          });
        },
      },
    });

    rzp.on("payment.failed", async (resp) => {
      await markRazorpayFailedClientAction({
        orderId: params.orderId,
        razorpayOrderId: params.gateway.razorpayOrderId,
        failureCode: resp.error?.code,
        failureReason: resp.error?.description,
      });
      setFailedOrder({
        orderId: params.orderId,
        orderNumber: params.orderNumber,
        reason: resp.error?.description ?? "Payment didn't go through.",
      });
    });

    rzp.open();
  }

  async function handlePlaceOrder() {
    if (!selectedAddressId) {
      toast.error("Please select or save a shipping address first.");
      return;
    }
    if (quote.hasBlockingIssues) {
      toast.error("Please resolve the issues highlighted in your order.");
      return;
    }

    setPlacing(true);
    const res = await placeOrderAction({
      idempotencyKey,
      addressId: selectedAddressId,
      paymentMethod,
      couponCode: quote.coupon?.code ?? null,
      deliveryInstructions: deliveryInstructions.trim() || null,
      buyNow,
      expectedTotalPaise: quote.totalPaise,
    });
    setPlacing(false);

    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    if (res.data.outcome === "blocked") {
      setQuote(res.data.quote);
      const blockingIssue = res.data.issues.find((i) => i.blocking);
      toast.error(
        blockingIssue?.message ??
          "Some items or delivery availability changed. Please review.",
      );
      return;
    }

    if (!buyNow) {
      setCartCount(0);
    }

    if (res.data.paymentMethod === "razorpay") {
      if (res.data.gateway) {
        openRazorpayGateway({
          orderId: res.data.orderId,
          orderNumber: res.data.orderNumber,
          gateway: res.data.gateway,
        });
      } else {
        setFailedOrder({
          orderId: res.data.orderId,
          orderNumber: res.data.orderNumber,
          reason: "Online payment couldn't be started for this order.",
        });
      }
      return;
    }

    router.push(
      `/checkout/success?order=${encodeURIComponent(res.data.orderNumber)}`,
    );
  }

  async function handleRetryPayment() {
    if (!failedOrder) return;
    setPlacing(true);
    const res = await retryRazorpayPaymentAction({ orderId: failedOrder.orderId });
    setPlacing(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    setFailedOrder(null);
    openRazorpayGateway({
      orderId: res.data.orderId,
      orderNumber: res.data.orderNumber,
      gateway: res.data.gateway,
    });
  }

  async function handleSwitchToCod() {
    if (!failedOrder) return;
    setPlacing(true);
    const res = await switchOrderToCodAction({ orderId: failedOrder.orderId });
    setPlacing(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    router.push(
      `/checkout/success?order=${encodeURIComponent(res.data.orderNumber)}`,
    );
  }

  if (quote.lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Nothing to check out"
        description="Add items to your cart or choose Buy Now from a product page."
        actionLabel="Browse products"
        actionHref="/shop"
      />
    );
  }

  const canPlaceOrder =
    Boolean(selectedAddressId) &&
    !quote.hasBlockingIssues &&
    (paymentMethod === "cod" ? quote.codEligible && codEnabled : onlinePaymentsEnabled);

  return (
    <>
      {onlinePaymentsEnabled ? (
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
        />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-8">
          {failedOrder ? (
            <div
              role="alert"
              className="space-y-3 rounded-[var(--radius-lg)] border border-danger/40 bg-danger/10 p-5"
            >
              <h2 className="font-display text-lg text-ink-900">
                Payment didn&apos;t go through for {failedOrder.orderNumber}
              </h2>
              <p className="text-sm text-ink-700">{failedOrder.reason}</p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  loading={placing}
                  onClick={handleRetryPayment}
                >
                  Retry Payment
                </Button>
                {quote.codEligible && codEnabled ? (
                  <Button
                    type="button"
                    variant="outline"
                    loading={placing}
                    onClick={handleSwitchToCod}
                  >
                    Switch to Cash on Delivery
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {quote.issues.length > 0 ? (
            <div
              role="alert"
              className="space-y-2 rounded-[var(--radius-md)] border border-warning/40 bg-warning/10 p-4 text-sm text-ink-900"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
                <span>Order Alerts</span>
              </div>
              <ul className="list-disc space-y-1 pl-5 text-xs text-ink-700">
                {quote.issues.map((issue, idx) => (
                  <li key={`${issue.code}-${idx}`}>{issue.message}</li>
                ))}
              </ul>
              {quote.issues.some((i) => i.code === "NOT_SERVICEABLE") ? (
                <p className="text-xs text-ink-700">
                  Tip: Edit or add a shipping address with a serviceable Ramgarh PIN code (sample PINs:{" "}
                  <span className="font-semibold">829122, 822012, 829119</span>).
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Step 1: Address Selection */}
          <section className="space-y-4 rounded-[18px] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-forest-100 text-forest-700" aria-hidden="true">
                  <MapPin className="size-4" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl text-ink-900">
                  1. Delivery Address
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (showNewAddressForm) resetAddressForm();
                  setShowNewAddressForm((v) => !v);
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>{showNewAddressForm ? "Hide form" : "Add new address"}</span>
              </Button>
            </div>

            {addresses.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const selected = addr.id === selectedAddressId;
                  return (
                    <label
                      key={addr.id}
                      className={cn(
                        "flex cursor-pointer flex-col gap-1.5 rounded-[var(--radius-md)] border p-4 text-sm transition-colors",
                        selected
                          ? "border-forest-700 bg-forest-100/50"
                          : "border-beige-300 bg-cream-50 hover:bg-beige-200/40",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="shippingAddress"
                            checked={selected}
                            onChange={() => handleSelectAddress(addr)}
                            className="size-4 accent-forest-700"
                          />
                          <span className="font-semibold text-ink-900">
                            {addr.fullName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline">{addr.label}</Badge>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              startEditCheckoutAddress(addr);
                            }}
                            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-forest-700 hover:bg-forest-100"
                          >
                            <Pencil className="size-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </div>
                      <p className="pl-6 text-xs text-ink-700">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ""}
                        {addr.landmark ? ` (${addr.landmark})` : ""}
                      </p>
                      <p className="pl-6 text-xs text-ink-700">
                        {addr.city}, {addr.district}, {addr.state} —{" "}
                        <strong className="font-semibold">{addr.pincode}</strong>
                      </p>
                      <p className="pl-6 text-xs text-ink-600 tabular-nums">
                        Phone: {addr.phone}
                      </p>
                    </label>
                  );
                })}
              </div>
            ) : null}

            {showNewAddressForm ? (
              <form
                onSubmit={handleSaveNewAddress}
                className="space-y-4 rounded-[var(--radius-md)] border border-beige-300 bg-beige-200/30 p-4"
              >
                <p className="text-sm font-semibold text-ink-900">
                  {editingAddressId ? "Edit Shipping Address" : "New Shipping Address"}
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field id="addr-label" label="Label" error={addrErrors.label?.[0]} required>
                    <Input
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Home / Office"
                      required
                    />
                  </Field>
                  <Field
                    id="addr-name"
                    label="Full name"
                    error={addrErrors.fullName?.[0]}
                    required
                  >
                    <Input
                      value={addrFullName}
                      onChange={(e) => setAddrFullName(e.target.value)}
                      required
                    />
                  </Field>
                  <Field
                    id="addr-phone"
                    label="10-digit Phone"
                    error={addrErrors.phone?.[0]}
                    required
                  >
                    <Input
                      inputMode="numeric"
                      maxLength={10}
                      value={addrPhone}
                      onChange={(e) =>
                        setAddrPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      required
                    />
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    id="addr-line1"
                    label="House / Street / Locality"
                    error={addrErrors.line1?.[0]}
                    required
                  >
                    <Input
                      value={addrLine1}
                      onChange={(e) => setAddrLine1(e.target.value)}
                      required
                    />
                  </Field>
                  <Field id="addr-line2" label="Apartment / Area (optional)" error={addrErrors.line2?.[0]}>
                    <Input
                      value={addrLine2}
                      onChange={(e) => setAddrLine2(e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <Field id="addr-city" label="City / Town" error={addrErrors.city?.[0]} required>
                    <Input
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      required
                    />
                  </Field>
                  <Field id="addr-district" label="District" error={addrErrors.district?.[0]} required>
                    <Input
                      value={addrDistrict}
                      onChange={(e) => setAddrDistrict(e.target.value)}
                      required
                    />
                  </Field>
                  <Field id="addr-state" label="State" error={addrErrors.state?.[0]} required>
                    <Input
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      required
                    />
                  </Field>
                  <Field id="addr-pin" label="6-digit PIN" error={addrErrors.pincode?.[0]} required>
                    <Input
                      inputMode="numeric"
                      maxLength={6}
                      value={addrPincode}
                      onChange={(e) => void handleCheckoutPincodeChange(e.target.value)}
                      required
                    />
                  </Field>
                </div>
                {pinStatusHint ? (
                  <p
                    className={cn(
                      "text-xs font-medium",
                      pinStatusHint.serviceable ? "text-forest-700" : "text-danger",
                    )}
                    aria-live="polite"
                  >
                    {pinStatusHint.message}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-600">
                  <span>Sample serviceable PINs:</span>
                  {SAMPLE_SERVICEABLE_PINCODES.map((sample) => (
                    <button
                      key={sample.pincode}
                      type="button"
                      onClick={() => void handleCheckoutPincodeChange(sample.pincode)}
                      className="cursor-pointer rounded-full border border-beige-300 bg-cream-50 px-2 py-0.5 font-medium text-ink-800 transition-colors hover:border-forest-700 hover:bg-beige-200"
                    >
                      {sample.pincode} ({sample.label})
                    </button>
                  ))}
                </div>

                <Field id="addr-landmark" label="Landmark (optional)">
                  <Input
                    value={addrLandmark}
                    onChange={(e) => setAddrLandmark(e.target.value)}
                  />
                </Field>

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" variant="primary" loading={savingAddress}>
                    {editingAddressId ? "Save Changes & Use Address" : "Save & Use Address"}
                  </Button>
                  {editingAddressId ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowNewAddressForm(false);
                        resetAddressForm();
                      }}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            ) : null}
          </section>

          {/* Step 2: Delivery Notes */}
          <section className="space-y-3 rounded-[18px] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-beige-200 text-ink-800 text-sm font-bold" aria-hidden="true">
                2
              </span>
              <h2 className="font-display text-xl text-ink-900">
                2. Delivery Instructions (Optional)
              </h2>
            </div>
            <Textarea
              rows={2}
              maxLength={500}
              value={deliveryInstructions}
              onChange={(e) => setDeliveryInstructions(e.target.value)}
              placeholder="Gate instructions, landmark notes, or preferred delivery timing..."
            />
          </section>

          {/* Step 3: Payment Method */}
          <section className="space-y-4 rounded-[18px] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-terracotta-100 text-terracotta-700 text-sm font-bold" aria-hidden="true">
                3
              </span>
              <h2 className="font-display text-xl text-ink-900">
                3. Payment Method
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {codEnabled ? (
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors",
                    paymentMethod === "cod"
                      ? "border-forest-700 bg-forest-100/50"
                      : "border-beige-300 bg-cream-50",
                    !quote.codEligible && "cursor-not-allowed opacity-60",
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "cod"}
                    disabled={!quote.codEligible}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1 size-4 accent-forest-700"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-semibold text-ink-900">
                      <Banknote className="size-4 text-forest-700" aria-hidden="true" />
                      <span>Cash on Delivery</span>
                    </div>
                    <p className="text-xs text-ink-600">
                      {quote.codEligible
                        ? `Pay in cash or UPI upon delivery (up to ${formatINR(quote.codMaxOrderPaise)}).`
                        : "Cash on Delivery is unavailable for this PIN code or order total."}
                    </p>
                  </div>
                </label>
              ) : null}

              {onlinePaymentsEnabled ? (
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors",
                    paymentMethod === "razorpay"
                      ? "border-forest-700 bg-forest-100/50"
                      : "border-beige-300 bg-cream-50",
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "razorpay"}
                    onChange={() => setPaymentMethod("razorpay")}
                    className="mt-1 size-4 accent-forest-700"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-semibold text-ink-900">
                      <CreditCard className="size-4 text-forest-700" aria-hidden="true" />
                      <span>Pay Online (Razorpay)</span>
                    </div>
                    <p className="text-xs text-ink-600">
                      UPI, Credit/Debit Cards, Netbanking, and Wallets.
                    </p>
                  </div>
                </label>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="space-y-5 lg:col-span-4">
          <div className="space-y-3 rounded-[18px] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-lg text-ink-900">
              Items ({quote.lines.reduce((s, l) => s + l.quantity, 0)})
            </h2>
            <ul className="divide-y divide-beige-300 text-xs">
              {quote.lines.map((line) => (
                <li
                  key={line.variantId}
                  className="flex items-start justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="font-semibold text-ink-900">
                      {line.productName}
                    </p>
                    <p className="text-ink-600">
                      {line.variantName} × {line.quantity}
                    </p>
                  </div>
                  <Price pricePaise={line.lineTotalPaise} size="sm" />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
            <label
              htmlFor="checkout-coupon"
              className="text-xs font-semibold text-ink-900"
            >
              Coupon Code
            </label>
            <div className="mt-2 flex gap-2">
              <Input
                id="checkout-coupon"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter coupon"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const selected = addresses.find((a) => a.id === selectedAddressId);
                  refreshQuote(selected?.pincode ?? null, couponInput.trim() || null);
                }}
              >
                Apply
              </Button>
            </div>
          </div>

          <OrderSummary quote={quote} />

          <Button
            type="button"
            variant="accent"
            size="lg"
            loading={placing}
            disabled={!canPlaceOrder}
            onClick={handlePlaceOrder}
            className="w-full rounded-full bg-terracotta-600 font-semibold text-cream-50 hover:bg-terracotta-700"
          >
            {paymentMethod === "razorpay"
              ? `Pay ${formatINR(quote.totalPaise)} Online`
              : `Place COD Order · ${formatINR(quote.totalPaise)}`}
          </Button>

          <p className="text-center text-xs text-ink-500">
            Final totals, discounts, and stock are verified on our server before
            order confirmation.{" "}
            <Link href="/cart" className="underline hover:text-forest-700">
              Back to cart
            </Link>
          </p>
        </aside>
      </div>
    </>
  );
}
