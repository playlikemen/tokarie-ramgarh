"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Edit3, Plus, Tag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSection } from "@/components/admin/form-section";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import {
  createCouponAction,
  deleteCouponAction,
  toggleCouponActiveAction,
  updateCouponAction,
} from "@/server/actions/admin/coupons";

export interface SerializedAdminCoupon {
  id: string;
  code: string;
  description: string | null;
  type: "percentage" | "fixed";
  value: number;
  minOrderPaise: number;
  maxDiscountPaise: number | null;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  firstOrderOnly: boolean;
  scope: "all" | "products" | "categories";
  productIds: string[];
  categoryIds: string[];
  isActive: boolean;
  timesUsed: number;
  redemptionCount: number;
  totalDiscountGivenPaise: number;
  lastRedeemedAt: string | null;
  createdAt: string;
}

export interface PickerOption {
  id: string;
  name: string;
  slug: string;
}

interface CouponsManagerProps {
  coupons: SerializedAdminCoupon[];
  productOptions: PickerOption[];
  categoryOptions: PickerOption[];
}

interface CouponDraft {
  id: string | null;
  code: string;
  description: string;
  type: "percentage" | "fixed";
  valueInput: string;
  minOrderRupees: string;
  maxDiscountRupees: string;
  startsAt: string;
  endsAt: string;
  usageLimit: string;
  perCustomerLimit: string;
  firstOrderOnly: boolean;
  scope: "all" | "products" | "categories";
  productIds: string[];
  categoryIds: string[];
  isActive: boolean;
}

const dtFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function toLocalDateTimeValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalDateTimeValue(val: string): string | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return parsed.toISOString();
}

function emptyDraft(): CouponDraft {
  return {
    id: null,
    code: "",
    description: "",
    type: "percentage",
    valueInput: "10",
    minOrderRupees: "0",
    maxDiscountRupees: "",
    startsAt: "",
    endsAt: "",
    usageLimit: "",
    perCustomerLimit: "",
    firstOrderOnly: false,
    scope: "all",
    productIds: [],
    categoryIds: [],
    isActive: true,
  };
}

function draftFromCoupon(c: SerializedAdminCoupon): CouponDraft {
  return {
    id: c.id,
    code: c.code,
    description: c.description ?? "",
    type: c.type,
    valueInput:
      c.type === "fixed" ? String(paiseToRupees(c.value)) : String(c.value),
    minOrderRupees: String(paiseToRupees(c.minOrderPaise)),
    maxDiscountRupees:
      c.maxDiscountPaise !== null
        ? String(paiseToRupees(c.maxDiscountPaise))
        : "",
    startsAt: toLocalDateTimeValue(c.startsAt),
    endsAt: toLocalDateTimeValue(c.endsAt),
    usageLimit: c.usageLimit !== null ? String(c.usageLimit) : "",
    perCustomerLimit:
      c.perCustomerLimit !== null ? String(c.perCustomerLimit) : "",
    firstOrderOnly: c.firstOrderOnly,
    scope: c.scope,
    productIds: c.productIds,
    categoryIds: c.categoryIds,
    isActive: c.isActive,
  };
}

export function CouponsManager({
  coupons,
  productOptions,
  categoryOptions,
}: CouponsManagerProps) {
  const router = useRouter();
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<CouponDraft>(emptyDraft());
  const [pickerFilter, setPickerFilter] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPending, startTransition] = useTransition();

  function openCreate() {
    setDraft(emptyDraft());
    setPickerFilter("");
    setFormError(null);
    setFieldErrors({});
    setEditorOpen(true);
  }

  function openEdit(c: SerializedAdminCoupon) {
    setDraft(draftFromCoupon(c));
    setPickerFilter("");
    setFormError(null);
    setFieldErrors({});
    setEditorOpen(true);
  }

  function toggleTargetId(field: "productIds" | "categoryIds", id: string) {
    setDraft((prev) => {
      const exists = prev[field].includes(id);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((x) => x !== id)
          : [...prev[field], id],
      };
    });
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsedValueNum = Number(draft.valueInput);
    const parsedMinNum = Number(draft.minOrderRupees || "0");
    const parsedMaxNum = draft.maxDiscountRupees.trim()
      ? Number(draft.maxDiscountRupees)
      : null;

    if (!Number.isFinite(parsedValueNum) || parsedValueNum <= 0) {
      setFieldErrors({ value: ["Enter a positive discount value."] });
      return;
    }
    if (!Number.isFinite(parsedMinNum) || parsedMinNum < 0) {
      setFieldErrors({ minOrderPaise: ["Enter a valid minimum order."] });
      return;
    }
    if (
      parsedMaxNum !== null &&
      (!Number.isFinite(parsedMaxNum) || parsedMaxNum <= 0)
    ) {
      setFieldErrors({ maxDiscountPaise: ["Max discount must be positive."] });
      return;
    }

    const valueInt =
      draft.type === "fixed"
        ? rupeesToPaise(parsedValueNum)
        : Math.round(parsedValueNum);
    const minOrderPaise = rupeesToPaise(parsedMinNum);
    const maxDiscountPaise =
      draft.type === "percentage" && parsedMaxNum !== null
        ? rupeesToPaise(parsedMaxNum)
        : null;

    const usageLimit = draft.usageLimit.trim()
      ? Math.round(Number(draft.usageLimit))
      : null;
    const perCustomerLimit = draft.perCustomerLimit.trim()
      ? Math.round(Number(draft.perCustomerLimit))
      : null;

    const payload = {
      code: draft.code.trim().toUpperCase(),
      description: draft.description.trim() || null,
      type: draft.type,
      value: valueInt,
      minOrderPaise,
      maxDiscountPaise,
      startsAt: fromLocalDateTimeValue(draft.startsAt),
      endsAt: fromLocalDateTimeValue(draft.endsAt),
      usageLimit,
      perCustomerLimit,
      firstOrderOnly: draft.firstOrderOnly,
      scope: draft.scope,
      productIds: draft.scope === "products" ? draft.productIds : [],
      categoryIds: draft.scope === "categories" ? draft.categoryIds : [],
      isActive: draft.isActive,
    };

    startTransition(async () => {
      const res = draft.id
        ? await updateCouponAction({ id: draft.id, ...payload })
        : await createCouponAction(payload);

      if (!res.ok) {
        setFormError(res.error.message);
        setFieldErrors(res.error.fieldErrors ?? {});
        toast.error(res.error.message);
        return;
      }

      toast.success(
        draft.id
          ? `Coupon ${payload.code} updated.`
          : `Coupon ${payload.code} created.`,
      );
      setEditorOpen(false);
      router.refresh();
    });
  }

  function handleToggleActive(coupon: SerializedAdminCoupon, nextActive: boolean) {
    startTransition(async () => {
      const res = await toggleCouponActiveAction({
        id: coupon.id,
        isActive: nextActive,
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(
        `Coupon ${coupon.code} ${nextActive ? "activated" : "deactivated"}.`,
      );
      router.refresh();
    });
  }

  const filteredProducts = productOptions.filter((p) =>
    p.name.toLowerCase().includes(pickerFilter.toLowerCase()),
  );
  const filteredCategories = categoryOptions.filter((c) =>
    c.name.toLowerCase().includes(pickerFilter.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-ink-900">Coupons</h1>
          <p className="text-sm text-ink-600">
            Create and manage discount codes, eligibility rules, and redemptions.
          </p>
        </div>

        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" aria-hidden="true" />
          New Coupon
        </Button>
      </div>

      {editorOpen ? (
        <FormSection
          title={draft.id ? `Edit Coupon: ${draft.code}` : "Create Coupon"}
          description="Configure discount rules, date limits, usage caps, and catalog scope"
          actions={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditorOpen(false)}
            >
              <X className="size-4" aria-hidden="true" />
              Close
            </Button>
          }
        >
          <form onSubmit={handleSave} className="space-y-5">
            {formError ? (
              <div
                role="alert"
                className="rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100 px-3 py-2 text-xs font-medium text-danger-600"
              >
                {formError}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Field
                id="coupon-code"
                label="Coupon Code"
                required
                hint="Uppercase letters, numbers, - and _ only."
                error={fieldErrors.code?.[0]}
              >
                <Input
                  value={draft.code}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="RAMGARH10"
                />
              </Field>

              <Field
                id="coupon-type"
                label="Discount Type"
                required
                error={fieldErrors.type?.[0]}
              >
                <select
                  value={draft.type}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      type: e.target.value as "percentage" | "fixed",
                      maxDiscountRupees:
                        e.target.value === "fixed" ? "" : p.maxDiscountRupees,
                    }))
                  }
                  className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-forest-700"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
              </Field>

              <Field
                id="coupon-value"
                label={
                  draft.type === "percentage"
                    ? "Percentage Off (%)"
                    : "Discount Amount (₹)"
                }
                required
                hint={
                  draft.type === "percentage"
                    ? "Enter 1 to 100."
                    : "Converted to integer paise."
                }
                error={fieldErrors.value?.[0]}
              >
                <Input
                  type="number"
                  step={draft.type === "percentage" ? "1" : "0.01"}
                  min="1"
                  max={draft.type === "percentage" ? "100" : undefined}
                  value={draft.valueInput}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, valueInput: e.target.value }))
                  }
                />
              </Field>
            </div>

            <Field
              id="coupon-description"
              label="Description"
              error={fieldErrors.description?.[0]}
            >
              <Textarea
                value={draft.description}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, description: e.target.value }))
                }
                rows={2}
                placeholder="Internal or storefront summary of this promotion..."
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <Field
                id="coupon-min-order"
                label="Minimum Eligible Order (₹)"
                error={fieldErrors.minOrderPaise?.[0]}
              >
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={draft.minOrderRupees}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, minOrderRupees: e.target.value }))
                  }
                />
              </Field>

              <Field
                id="coupon-max-discount"
                label="Max Discount Cap (₹)"
                hint={
                  draft.type === "percentage"
                    ? "Optional cap for % discounts."
                    : "Only applies to percentage coupons."
                }
                error={fieldErrors.maxDiscountPaise?.[0]}
              >
                <Input
                  type="number"
                  step="0.01"
                  min="1"
                  disabled={draft.type === "fixed"}
                  value={draft.maxDiscountRupees}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      maxDiscountRupees: e.target.value,
                    }))
                  }
                />
              </Field>

              <Field
                id="coupon-usage-limit"
                label="Total Usage Limit"
                hint="Blank = unlimited."
                error={fieldErrors.usageLimit?.[0]}
              >
                <Input
                  type="number"
                  min="1"
                  value={draft.usageLimit}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, usageLimit: e.target.value }))
                  }
                  placeholder="Unlimited"
                />
              </Field>

              <Field
                id="coupon-per-customer-limit"
                label="Per-Customer Limit"
                hint="Blank = unlimited."
                error={fieldErrors.perCustomerLimit?.[0]}
              >
                <Input
                  type="number"
                  min="1"
                  value={draft.perCustomerLimit}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      perCustomerLimit: e.target.value,
                    }))
                  }
                  placeholder="Unlimited"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Field
                id="coupon-starts-at"
                label="Starts At"
                error={fieldErrors.startsAt?.[0]}
              >
                <Input
                  type="datetime-local"
                  value={draft.startsAt}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, startsAt: e.target.value }))
                  }
                />
              </Field>

              <Field
                id="coupon-ends-at"
                label="Ends At"
                error={fieldErrors.endsAt?.[0]}
              >
                <Input
                  type="datetime-local"
                  value={draft.endsAt}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, endsAt: e.target.value }))
                  }
                />
              </Field>

              <Field
                id="coupon-scope"
                label="Applicability Scope"
                error={fieldErrors.scope?.[0]}
              >
                <select
                  value={draft.scope}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      scope: e.target.value as "all" | "products" | "categories",
                    }))
                  }
                  className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-forest-700"
                >
                  <option value="all">All Products</option>
                  <option value="products">Specific Products</option>
                  <option value="categories">Specific Categories</option>
                </select>
              </Field>
            </div>

            {draft.scope === "products" ? (
              <div className="space-y-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink-900">
                    Select Eligible Products ({draft.productIds.length} selected)
                  </p>
                  <Input
                    value={pickerFilter}
                    onChange={(e) => setPickerFilter(e.target.value)}
                    placeholder="Filter products..."
                    className="min-h-9 w-56 py-1 text-xs"
                  />
                </div>
                {fieldErrors.productIds?.[0] ? (
                  <p className="text-xs font-medium text-danger-600">
                    {fieldErrors.productIds[0]}
                  </p>
                ) : null}
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pt-1 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((p) => {
                    const checked = draft.productIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className="flex cursor-pointer items-center gap-2 rounded border border-beige-300 bg-cream-50 px-2.5 py-2 text-xs hover:bg-beige-200/40"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() =>
                            toggleTargetId("productIds", p.id)
                          }
                        />
                        <span className="truncate text-ink-900">{p.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {draft.scope === "categories" ? (
              <div className="space-y-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink-900">
                    Select Eligible Categories ({draft.categoryIds.length}{" "}
                    selected)
                  </p>
                  <Input
                    value={pickerFilter}
                    onChange={(e) => setPickerFilter(e.target.value)}
                    placeholder="Filter categories..."
                    className="min-h-9 w-56 py-1 text-xs"
                  />
                </div>
                {fieldErrors.categoryIds?.[0] ? (
                  <p className="text-xs font-medium text-danger-600">
                    {fieldErrors.categoryIds[0]}
                  </p>
                ) : null}
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pt-1 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCategories.map((c) => {
                    const checked = draft.categoryIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className="flex cursor-pointer items-center gap-2 rounded border border-beige-300 bg-cream-50 px-2.5 py-2 text-xs hover:bg-beige-200/40"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() =>
                            toggleTargetId("categoryIds", c.id)
                          }
                        />
                        <span className="truncate text-ink-900">{c.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-900">
                <Checkbox
                  checked={draft.firstOrderOnly}
                  onCheckedChange={(v) =>
                    setDraft((p) => ({ ...p, firstOrderOnly: v === true }))
                  }
                />
                <span>First non-cancelled order only</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-900">
                <Checkbox
                  checked={draft.isActive}
                  onCheckedChange={(v) =>
                    setDraft((p) => ({ ...p, isActive: v === true }))
                  }
                />
                <span>Active</span>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-beige-300 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditorOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                {draft.id ? "Save Changes" : "Create Coupon"}
              </Button>
            </div>
          </form>
        </FormSection>
      ) : null}

      {coupons.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No coupons yet"
          description="Create promotional discount codes for customers to apply in cart and checkout."
          actionLabel="Create first coupon"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 shadow-[var(--shadow-card)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-beige-300 bg-beige-200/70 text-xs font-semibold tracking-[0.04em] text-ink-700 uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer & Rules</th>
                <th className="px-4 py-3">Scope</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3 text-right">Usage & Savings</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-300">
              {coupons.map((c) => {
                const canDelete = c.timesUsed === 0 && c.redemptionCount === 0;
                return (
                  <tr key={c.id} className="hover:bg-beige-200/35">
                    <td className="px-4 py-3 align-top">
                      <p className="font-semibold text-forest-800">{c.code}</p>
                      {c.description ? (
                        <p className="max-w-xs text-xs text-ink-600">
                          {c.description}
                        </p>
                      ) : null}
                      {c.firstOrderOnly ? (
                        <Badge variant="accent" className="mt-1">
                          First order only
                        </Badge>
                      ) : null}
                    </td>

                    <td className="px-4 py-3 align-top text-xs text-ink-800 tabular-nums">
                      <p className="font-semibold text-ink-900">
                        {c.type === "percentage"
                          ? `${c.value}% off`
                          : `${formatINR(c.value)} off`}
                        {c.maxDiscountPaise !== null
                          ? ` (max ${formatINR(c.maxDiscountPaise)})`
                          : ""}
                      </p>
                      <p className="text-ink-600">
                        Min order: {formatINR(c.minOrderPaise)}
                      </p>
                      {c.perCustomerLimit !== null ? (
                        <p className="text-ink-500">
                          Limit {c.perCustomerLimit} / customer
                        </p>
                      ) : null}
                    </td>

                    <td className="px-4 py-3 align-top text-xs text-ink-700">
                      {c.scope === "all"
                        ? "All products"
                        : c.scope === "products"
                          ? `${c.productIds.length} product(s)`
                          : `${c.categoryIds.length} category(s)`}
                    </td>

                    <td className="px-4 py-3 align-top text-xs text-ink-600 tabular-nums">
                      <p>
                        Start:{" "}
                        {c.startsAt
                          ? dtFormatter.format(new Date(c.startsAt))
                          : "Immediate"}
                      </p>
                      <p>
                        End:{" "}
                        {c.endsAt
                          ? dtFormatter.format(new Date(c.endsAt))
                          : "No expiry"}
                      </p>
                    </td>

                    <td className="px-4 py-3 text-right align-top text-xs tabular-nums">
                      <p className="font-semibold text-ink-900">
                        {c.timesUsed} / {c.usageLimit ?? "∞"} used
                      </p>
                      <p className="text-ink-600">
                        {c.redemptionCount} redemption(s) ·{" "}
                        {formatINR(c.totalDiscountGivenPaise)} saved
                      </p>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={c.isActive}
                          onCheckedChange={(checked) =>
                            handleToggleActive(c, checked)
                          }
                          aria-label={`Toggle active state for ${c.code}`}
                        />
                        <StatusBadge
                          status={c.isActive ? "active" : "inactive"}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right align-top">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => openEdit(c)}
                        >
                          <Edit3 className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>

                        {canDelete ? (
                          <ConfirmDialog
                            trigger={
                              <Button
                                type="button"
                                variant="destructive"
                                size="xs"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                                Delete
                              </Button>
                            }
                            title={`Delete coupon ${c.code}?`}
                            description="This unused coupon will be permanently removed."
                            confirmLabel="Delete Coupon"
                            destructive
                            onConfirm={async () => {
                              const res = await deleteCouponAction({ id: c.id });
                              if (!res.ok) {
                                toast.error(res.error.message);
                                return;
                              }
                              toast.success(`Coupon ${c.code} deleted.`);
                              router.refresh();
                            }}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
