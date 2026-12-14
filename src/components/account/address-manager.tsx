"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  deleteAddressAction,
  saveAddressAction,
  setDefaultAddressAction,
  updateAddressAction,
} from "@/server/actions/account";
import type { SavedAddressItem } from "@/server/services/addresses";
import { checkoutAddressSchema } from "@/server/validators/checkout";

interface AddressManagerProps {
  initialAddresses: SavedAddressItem[];
}

export function AddressManager({ initialAddresses }: AddressManagerProps) {
  const router = useRouter();
  const [addresses, setAddresses] =
    useState<SavedAddressItem[]>(initialAddresses);
  const [showForm, setShowForm] = useState(initialAddresses.length === 0);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pinLookupMsg, setPinLookupMsg] = useState<string | null>(null);
  const [confirmDeleteAddr, setConfirmDeleteAddr] =
    useState<SavedAddressItem | null>(null);

  const [label, setLabel] = useState("Home");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("Ramgarh");
  const [state, setState] = useState("Jharkhand");
  const [pincode, setPincode] = useState("");
  const [isDefault, setIsDefault] = useState(initialAddresses.length === 0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function resetForm() {
    setEditingId(null);
    setPinLookupMsg(null);
    setFieldErrors({});
    setLabel("Home");
    setFullName("");
    setPhone("");
    setLine1("");
    setLine2("");
    setLandmark("");
    setCity("");
    setDistrict("Ramgarh");
    setState("Jharkhand");
    setPincode("");
    setIsDefault(false);
  }

  function startEditAddress(addr: SavedAddressItem) {
    setEditingId(addr.id);
    setPinLookupMsg(null);
    setFieldErrors({});
    setLabel(addr.label);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2 ?? "");
    setLandmark(addr.landmark ?? "");
    setCity(addr.city);
    setDistrict(addr.district);
    setState(addr.state);
    setPincode(addr.pincode);
    setIsDefault(addr.isDefault);
    setShowForm(true);
  }

  async function handlePincodeChange(raw: string) {
    const clean = raw.replace(/\D/g, "").slice(0, 6);
    setPincode(clean);
    if (clean.length < 6) {
      setPinLookupMsg(null);
      return;
    }
    try {
      const resp = await fetch(`/api/pincode?pincode=${encodeURIComponent(clean)}`);
      const json = (await resp.json()) as {
        ok: boolean;
        data?: {
          serviceable: boolean;
          areaName: string | null;
          localityName: string | null;
          district: string | null;
          state: string | null;
          message: string;
        };
      };
      if (resp.ok && json.ok && json.data) {
        if (json.data.areaName && !city.trim()) setCity(json.data.areaName);
        else if (json.data.areaName) setCity(json.data.areaName);
        if (json.data.district) setDistrict(json.data.district);
        if (json.data.state) setState(json.data.state);
        setPinLookupMsg(json.data.message);
      }
    } catch {
      // ignore offline lookup errors cleanly
    }
  }

  async function handleSaveAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});

    const parsed = checkoutAddressSchema.safeParse({
      label,
      fullName,
      phone,
      line1,
      line2,
      landmark,
      city,
      district,
      state,
      pincode,
      isDefault,
    });

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      setFieldErrors(flattened.fieldErrors);
      toast.error(
        flattened.formErrors[0] ?? "Please check the highlighted address fields.",
      );
      return;
    }

    setSaving(true);
    const res = editingId
      ? await updateAddressAction({ addressId: editingId, ...parsed.data })
      : await saveAddressAction(parsed.data);
    setSaving(false);

    if (!res.ok) {
      setFieldErrors(res.error.fieldErrors ?? {});
      toast.error(res.error.message);
      return;
    }

    const saved = res.data;
    setAddresses((prev) => {
      const filtered = editingId ? prev.filter((a) => a.id !== editingId) : prev;
      const base = saved.isDefault
        ? filtered.map((a) => ({ ...a, isDefault: false }))
        : filtered;
      return [saved, ...base];
    });

    setShowForm(false);
    const wasEditing = Boolean(editingId);
    resetForm();
    toast.success(wasEditing ? "Delivery address updated." : "Address saved.");
    router.refresh();
  }

  async function handleSetDefault(addressId: string) {
    setBusyId(addressId);
    const res = await setDefaultAddressAction({ addressId });
    setBusyId(null);

    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === addressId })),
    );
    toast.success("Default address updated.");
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteAddr) return;
    const targetId = confirmDeleteAddr.id;
    setBusyId(targetId);
    const res = await deleteAddressAction({ addressId: targetId });
    setBusyId(null);

    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    setAddresses((prev) => prev.filter((a) => a.id !== targetId));
    setConfirmDeleteAddr(null);
    toast.success("Address removed.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-600">
          {addresses.length} saved{" "}
          {addresses.length === 1 ? "address" : "addresses"}
        </p>
        <Button
          type="button"
          variant={showForm ? "outline" : "primary"}
          onClick={() => setShowForm((prev) => !prev)}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>{showForm ? "Hide Form" : "Add New Address"}</span>
        </Button>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSaveAddress}
          className="space-y-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] sm:p-6"
          noValidate
        >
          <h2 className="font-display text-xl text-ink-900">
            {editingId ? "Edit Delivery Address" : "New Delivery Address"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              id="acc-addr-label"
              label="Address label"
              error={fieldErrors.label?.[0]}
              required
            >
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Home / Office"
                required
              />
            </Field>
            <Field
              id="acc-addr-name"
              label="Recipient full name"
              error={fieldErrors.fullName?.[0]}
              required
            >
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </Field>
            <Field
              id="acc-addr-phone"
              label="10-digit Mobile"
              error={fieldErrors.phone?.[0]}
              required
            >
              <Input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="9876543210"
                required
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="acc-addr-line1"
              label="House / Street / Locality"
              error={fieldErrors.line1?.[0]}
              required
            >
              <Input
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                required
              />
            </Field>
            <Field
              id="acc-addr-line2"
              label="Apartment / Area (optional)"
              error={fieldErrors.line2?.[0]}
            >
              <Input
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Field
              id="acc-addr-city"
              label="City / Town"
              error={fieldErrors.city?.[0]}
              required
            >
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </Field>
            <Field
              id="acc-addr-district"
              label="District"
              error={fieldErrors.district?.[0]}
              required
            >
              <Input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                required
              />
            </Field>
            <Field
              id="acc-addr-state"
              label="State"
              error={fieldErrors.state?.[0]}
              required
            >
              <Input
                value={state}
                onChange={(e) => setState(e.target.value)}
                required
              />
            </Field>
            <Field
              id="acc-addr-pincode"
              label="6-digit PIN code"
              error={fieldErrors.pincode?.[0]}
              required
            >
              <Input
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => void handlePincodeChange(e.target.value)}
                placeholder="829122"
                required
              />
            </Field>
          </div>
          {pinLookupMsg ? (
            <p className="text-xs font-medium text-forest-700" aria-live="polite">
              {pinLookupMsg}
            </p>
          ) : null}

          <Field
            id="acc-addr-landmark"
            label="Landmark (optional)"
            error={fieldErrors.landmark?.[0]}
          >
            <Input
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
            />
          </Field>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink-900">
            <Checkbox
              checked={isDefault}
              onCheckedChange={(checked) => setIsDefault(Boolean(checked))}
            />
            <span>Make this my default delivery address</span>
          </label>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="primary" loading={saving}>
              {editingId ? "Save Changes" : "Save Address"}
            </Button>
            {addresses.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      ) : null}

      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses yet"
          description="Save a delivery address to speed up checkout across Ramgarh district."
          actionLabel="Add Address"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => {
            const isBusy = busyId === addr.id;
            return (
              <article
                key={addr.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]"
              >
                <div className="space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink-900">
                        {addr.fullName}
                      </span>
                      <Badge variant="outline">{addr.label}</Badge>
                    </div>
                    {addr.isDefault ? (
                      <Badge variant="verified">Default</Badge>
                    ) : null}
                  </div>
                  <p className="text-ink-700">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ""}
                  </p>
                  {addr.landmark ? (
                    <p className="text-xs text-ink-600">
                      Landmark: {addr.landmark}
                    </p>
                  ) : null}
                  <p className="text-ink-700">
                    {addr.city}, {addr.district}, {addr.state} —{" "}
                    <span className="font-semibold tabular-nums">
                      {addr.pincode}
                    </span>
                  </p>
                  <p className="text-xs text-ink-600 tabular-nums">
                    Phone: {addr.phone}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-beige-300 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => startEditAddress(addr)}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>

                  {!addr.isDefault ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={isBusy}
                      onClick={() => handleSetDefault(addr.id)}
                    >
                      <Star className="size-3.5" aria-hidden="true" />
                      <span>Set Default</span>
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => setConfirmDeleteAddr(addr)}
                    className="text-danger-600 hover:bg-danger-100 hover:text-danger-600"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(confirmDeleteAddr)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteAddr(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete saved address?</DialogTitle>
            <DialogDescription>
              {confirmDeleteAddr
                ? `Remove "${confirmDeleteAddr.label}" (${confirmDeleteAddr.line1}, ${confirmDeleteAddr.pincode}) from your saved addresses? Existing orders will keep their recorded address.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeleteAddr(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={Boolean(
                confirmDeleteAddr && busyId === confirmDeleteAddr.id,
              )}
              onClick={handleConfirmDelete}
            >
              Delete Address
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
