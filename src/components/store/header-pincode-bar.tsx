"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckCircle2, ChevronDown, MapPin, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/money";
import { SAMPLE_SERVICEABLE_PINCODES } from "@/lib/ramgarh-pincodes";
import { checkPincodeAction } from "@/server/actions/pincode";
import type { PincodeCheckResult } from "@/server/services/pincode";

const SAVED_PIN_KEY = "tr_delivery_pin";
const PIN_CHANGE_EVENT = "tokrie:pin-change";

interface SavedPinState {
  pincode: string;
  label: string;
}

let cachedRawPin: string | null | undefined;
let cachedParsedPin: SavedPinState | null = null;

function readSavedPin(): SavedPinState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SAVED_PIN_KEY);
    if (raw === cachedRawPin) return cachedParsedPin;
    cachedRawPin = raw;
    if (!raw) {
      cachedParsedPin = null;
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<SavedPinState>;
    cachedParsedPin =
      parsed.pincode && parsed.label
        ? { pincode: parsed.pincode, label: parsed.label }
        : null;
    return cachedParsedPin;
  } catch {
    return null;
  }
}

function subscribeSavedPin(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PIN_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PIN_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function HeaderPincodeBar({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const saved = useSyncExternalStore(
    subscribeSavedPin,
    readSavedPin,
    () => null,
  );
  const [pincode, setPincode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PincodeCheckResult | null>(null);

  async function runCheck(pin: string) {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await checkPincodeAction({ pincode: pin });
      if (!res.ok) {
        setResult(null);
        setErrorMsg(res.error.fieldErrors?.pincode?.[0] ?? res.error.message);
        return;
      }
      setResult(res.data);
      if (res.data.serviceable) {
        const label =
          res.data.areaName ||
          res.data.localityName ||
          res.data.district ||
          "Ramgarh";
        const next = { pincode: res.data.pincode, label };
        try {
          window.localStorage.setItem(SAVED_PIN_KEY, JSON.stringify(next));
          window.dispatchEvent(new Event(PIN_CHANGE_EVENT));
        } catch {
          // Ignore
        }
      }
    } catch {
      setErrorMsg("Unable to verify PIN right now. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (saved && !pincode) setPincode(saved.pincode);
          setOpen(true);
        }}
        className={
          className ??
          "flex w-full items-center justify-between gap-2 text-left text-xs text-ink-800"
        }
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <MapPin
            className="size-3.5 shrink-0 text-terracotta-600"
            aria-hidden="true"
          />
          <span className="truncate font-medium">
            {saved
              ? `Deliver to ${saved.label} · ${saved.pincode}`
              : "Delivering across Ramgarh · Select PIN"}
          </span>
        </span>
        <ChevronDown
          className="size-3.5 shrink-0 text-ink-500"
          aria-hidden="true"
        />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Choose Delivery PIN Code</DialogTitle>
            <DialogDescription>
              Check delivery availability, shipping fees, and Cash on Delivery
              across Ramgarh district.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runCheck(pincode);
            }}
            className="flex gap-2"
          >
            <Input
              id="header-pincode-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) =>
                setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="e.g. 829122"
              aria-label="Delivery PIN code"
              className="flex-1"
            />
            <Button type="submit" variant="primary" loading={loading}>
              Check
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-600">
            <span>Quick select:</span>
            {SAMPLE_SERVICEABLE_PINCODES.map((sample) => (
              <button
                key={sample.pincode}
                type="button"
                onClick={() => {
                  setPincode(sample.pincode);
                  void runCheck(sample.pincode);
                }}
                className="cursor-pointer rounded-full border border-beige-300 bg-cream-100 px-2.5 py-1 font-medium text-ink-800 hover:border-forest-700 hover:bg-beige-200"
              >
                {sample.pincode} · {sample.label}
              </button>
            ))}
          </div>

          {errorMsg ? (
            <p className="text-xs font-medium text-danger-600" role="alert">
              {errorMsg}
            </p>
          ) : null}

          {result ? (
            <div
              className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200/40 p-3 text-xs"
              aria-live="polite"
            >
              {result.serviceable ? (
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-forest-700"
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="mt-0.5 size-4 shrink-0 text-danger-600"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1">
                <p className="font-semibold text-ink-900">{result.message}</p>
                {result.serviceable ? (
                  <p className="text-ink-600">
                    {result.etaMinDays !== null && result.etaMaxDays !== null
                      ? `ETA ${result.etaMinDays}–${result.etaMaxDays} days · `
                      : ""}
                    {result.shippingFeePaise !== null
                      ? `Shipping ${formatINR(result.shippingFeePaise)} · `
                      : ""}
                    {result.codAvailable ? "COD available" : "Prepaid only"}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
