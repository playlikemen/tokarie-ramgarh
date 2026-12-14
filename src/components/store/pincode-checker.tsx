"use client";

import { useState } from "react";
import { CheckCircle2, MapPin, XCircle } from "lucide-react";
import { useTokrieLocale } from "@/components/store/locale-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/money";
import { SAMPLE_SERVICEABLE_PINCODES } from "@/lib/ramgarh-pincodes";
import { checkPincodeAction } from "@/server/actions/pincode";
import type { PincodeCheckResult } from "@/server/services/pincode";

export function PincodeChecker() {
  const { t } = useTokrieLocale();
  const [pincode, setPincode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PincodeCheckResult | null>(null);

  async function checkPin(pinToCheck: string) {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await checkPincodeAction({ pincode: pinToCheck });
      if (!res.ok) {
        setResult(null);
        setErrorMsg(
          res.error.fieldErrors?.pincode?.[0] ?? res.error.message,
        );
        return;
      }
      setResult(res.data);
    } catch {
      setResult(null);
      setErrorMsg("Unable to check PIN availability right now. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await checkPin(pincode);
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
        <MapPin className="size-4 text-terracotta-600" aria-hidden="true" />
        <span>{t.pincode.heading}</span>
      </div>

      <form onSubmit={handleSubmit} className="mt-2.5 flex gap-2">
        <Input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder={t.pincode.placeholder}
          aria-label={t.pincode.placeholder}
          className="flex-1"
        />
        <Button type="submit" variant="outline" loading={loading}>
          {t.pincode.check}
        </Button>
      </form>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-600">
        <span>Try sample PINs:</span>
        {SAMPLE_SERVICEABLE_PINCODES.map((sample) => (
          <button
            key={sample.pincode}
            type="button"
            onClick={() => {
              setPincode(sample.pincode);
              void checkPin(sample.pincode);
            }}
            className="cursor-pointer rounded-full border border-beige-300 bg-cream-100 px-2 py-0.5 font-medium text-ink-800 transition-colors hover:border-forest-700 hover:bg-beige-200"
          >
            {sample.pincode} · {sample.label}
          </button>
        ))}
      </div>

      {errorMsg ? (
        <p className="mt-2 text-xs font-medium text-danger" role="alert">
          {errorMsg}
        </p>
      ) : null}

      {result ? (
        <div
          className="mt-3 flex items-start gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200/40 p-3 text-xs"
          aria-live="polite"
        >
          {result.serviceable ? (
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-forest-700"
              aria-hidden="true"
            />
          ) : (
            <XCircle
              className="mt-0.5 size-4 shrink-0 text-danger"
              aria-hidden="true"
            />
          )}
          <div className="space-y-1 text-ink-700">
            <p className="font-medium text-ink-900">{result.message}</p>
            {(result.areaName || result.district || result.state) ? (
              <p className="text-ink-600">
                {[result.areaName, result.localityName ? `${result.localityName} Block` : null, result.district, result.state]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
            {result.serviceable ? (
              <p className="text-ink-600">
                {result.etaMinDays !== null && result.etaMaxDays !== null
                  ? `Estimated delivery: ${result.etaMinDays}–${result.etaMaxDays} days`
                  : null}
                {result.shippingFeePaise !== null
                  ? ` · Standard shipping ${formatINR(result.shippingFeePaise)}`
                  : null}
                {result.codAvailable ? " · Cash on Delivery available" : " · Prepaid only"}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
