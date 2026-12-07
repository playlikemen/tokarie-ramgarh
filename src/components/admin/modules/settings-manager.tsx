"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, XCircle } from "lucide-react";
import { toast } from "sonner";
import { FormSection } from "@/components/admin/form-section";
import {
  ImageUploader,
  type UploadedImageItem,
} from "@/components/admin/image-uploader";
import { Field } from "@/components/shared/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { paiseToRupees, rupeesToPaise } from "@/lib/money";
import {
  updateDeliverySettingsAction,
  updateSocialSettingsAction,
  updateStoreSettingsAction,
} from "@/server/actions/admin/settings";
import type { IntegrationStatusItem } from "@/server/services/admin-settings";
import type {
  DeliverySettingsValue,
  SocialSettingsValue,
  StoreSettingsValue,
} from "@/server/validators/settings";

interface SettingsManagerProps {
  store: StoreSettingsValue;
  social: SocialSettingsValue;
  delivery: DeliverySettingsValue;
  integrations: IntegrationStatusItem[];
  hasReplaceBeforeLaunchWarning: boolean;
}

export function SettingsManager({
  store,
  social,
  delivery,
  integrations,
  hasReplaceBeforeLaunchWarning,
}: SettingsManagerProps) {
  const router = useRouter();

  // Store state
  const [storeName, setStoreName] = useState(store.name);
  const [storeTagline, setStoreTagline] = useState(store.tagline);
  const [storeLogos, setStoreLogos] = useState<UploadedImageItem[]>(
    store.logoUrl ? [{ url: store.logoUrl, alt: `${store.name} logo` }] : [],
  );
  const [supportEmail, setSupportEmail] = useState(store.supportEmail);
  const [supportPhone, setSupportPhone] = useState(store.supportPhone);
  const [address, setAddress] = useState(store.address);
  const [gstin, setGstin] = useState(store.gstin);
  const [savingStore, setSavingStore] = useState(false);

  // Social state
  const [instagram, setInstagram] = useState(social.instagram);
  const [facebook, setFacebook] = useState(social.facebook);
  const [youtube, setYoutube] = useState(social.youtube);
  const [whatsapp, setWhatsapp] = useState(social.whatsapp);
  const [savingSocial, setSavingSocial] = useState(false);

  // Delivery state
  const [flatFeeRupees, setFlatFeeRupees] = useState(
    String(paiseToRupees(delivery.flatFeePaise)),
  );
  const [freeThresholdRupees, setFreeThresholdRupees] = useState(
    String(paiseToRupees(delivery.freeShippingThresholdPaise)),
  );
  const [defaultEtaDays, setDefaultEtaDays] = useState(
    String(delivery.defaultEtaDays),
  );
  const [codEnabled, setCodEnabled] = useState(delivery.codEnabled);
  const [codMaxRupees, setCodMaxRupees] = useState(
    String(paiseToRupees(delivery.codMaxOrderPaise)),
  );
  const [returnWindowDays, setReturnWindowDays] = useState(
    String(delivery.returnWindowDays),
  );
  const [allowAllPincodesInDev, setAllowAllPincodesInDev] = useState(
    delivery.allowAllPincodesInDev,
  );
  const [savingDelivery, setSavingDelivery] = useState(false);

  async function handleSaveStore(e: React.FormEvent) {
    e.preventDefault();
    setSavingStore(true);
    const res = await updateStoreSettingsAction({
      name: storeName,
      tagline: storeTagline,
      logoUrl: storeLogos[0]?.url ?? null,
      supportEmail,
      supportPhone,
      address,
      gstin,
    });
    setSavingStore(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Store details saved.");
    router.refresh();
  }

  async function handleSaveSocial(e: React.FormEvent) {
    e.preventDefault();
    setSavingSocial(true);
    const res = await updateSocialSettingsAction({
      instagram,
      facebook,
      youtube,
      whatsapp,
    });
    setSavingSocial(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Social links updated.");
    router.refresh();
  }

  async function handleSaveDelivery(e: React.FormEvent) {
    e.preventDefault();
    setSavingDelivery(true);
    const res = await updateDeliverySettingsAction({
      flatFeePaise: rupeesToPaise(Number.parseFloat(flatFeeRupees || "0")),
      freeShippingThresholdPaise: rupeesToPaise(
        Number.parseFloat(freeThresholdRupees || "0"),
      ),
      defaultEtaDays: Number.parseInt(defaultEtaDays || "4", 10),
      codEnabled,
      codMaxOrderPaise: rupeesToPaise(Number.parseFloat(codMaxRupees || "0")),
      returnWindowDays: Number.parseInt(returnWindowDays || "7", 10),
      allowAllPincodesInDev,
    });
    setSavingDelivery(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Delivery & COD rules saved.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {hasReplaceBeforeLaunchWarning ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-warning-600/40 bg-warning-100 p-4 text-sm font-medium text-warning-600"
        >
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <span>
            Store address still contains{" "}
            <code className="font-mono">[[REPLACE BEFORE LAUNCH]]</code>. Update
            it before going live.
          </span>
        </div>
      ) : null}

      <FormSection
        title="Store Identity & Support"
        description="Displayed in the storefront header, footer, invoices, and customer support pages."
      >
        <form onSubmit={handleSaveStore} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="store-name" label="Store Name" required>
              <Input
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                required
              />
            </Field>
            <Field id="store-tagline" label="Tagline" required>
              <Input
                value={storeTagline}
                onChange={(e) => setStoreTagline(e.target.value)}
                required
              />
            </Field>
          </div>

          <ImageUploader
            label="Store Logo (Optional)"
            folder="settings"
            multiple={false}
            value={storeLogos}
            onChange={setStoreLogos}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="store-email" label="Support Email">
              <Input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
              />
            </Field>
            <Field id="store-phone" label="Support Phone">
              <Input
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
              />
            </Field>
            <Field id="store-gstin" label="GSTIN (Optional)">
              <Input
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
              />
            </Field>
          </div>

          <Field id="store-address" label="Registered / Support Address">
            <Textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </Field>

          <Button type="submit" loading={savingStore}>
            Save Store Details
          </Button>
        </form>
      </FormSection>

      <FormSection
        title="Delivery & Cash on Delivery Rules"
        description="Server-side pricing engine computes shipping charges and COD eligibility from these rules."
      >
        <form onSubmit={handleSaveDelivery} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              id="delivery-flat-fee"
              label="Flat Shipping Fee (INR)"
              required
            >
              <Input
                type="number"
                min={0}
                step="0.01"
                value={flatFeeRupees}
                onChange={(e) => setFlatFeeRupees(e.target.value)}
                required
              />
            </Field>
            <Field
              id="delivery-free-threshold"
              label="Free Shipping Above (INR)"
              required
            >
              <Input
                type="number"
                min={0}
                step="0.01"
                value={freeThresholdRupees}
                onChange={(e) => setFreeThresholdRupees(e.target.value)}
                required
              />
            </Field>
            <Field
              id="delivery-default-eta"
              label="Default ETA (days)"
              required
            >
              <Input
                type="number"
                min={1}
                value={defaultEtaDays}
                onChange={(e) => setDefaultEtaDays(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="delivery-cod-max"
              label="COD Max Order Total (INR)"
              required
            >
              <Input
                type="number"
                min={0}
                step="0.01"
                value={codMaxRupees}
                onChange={(e) => setCodMaxRupees(e.target.value)}
                required
              />
            </Field>
            <Field
              id="delivery-return-window"
              label="Return Window (days)"
              required
            >
              <Input
                type="number"
                min={0}
                value={returnWindowDays}
                onChange={(e) => setReturnWindowDays(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Switch checked={codEnabled} onCheckedChange={setCodEnabled} />
              <span>Enable Cash on Delivery (COD)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Switch
                checked={allowAllPincodesInDev}
                onCheckedChange={setAllowAllPincodesInDev}
              />
              <span>Allow unconfigured PIN codes in dev mode</span>
            </label>
          </div>

          <Button type="submit" loading={savingDelivery}>
            Save Delivery Rules
          </Button>
        </form>
      </FormSection>

      <FormSection
        title="Social Media Links"
        description="Shown in the storefront footer when populated."
      >
        <form onSubmit={handleSaveSocial} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="social-instagram" label="Instagram URL">
              <Input
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/..."
              />
            </Field>
            <Field id="social-facebook" label="Facebook URL">
              <Input
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="https://facebook.com/..."
              />
            </Field>
            <Field id="social-youtube" label="YouTube URL">
              <Input
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                placeholder="https://youtube.com/..."
              />
            </Field>
            <Field id="social-whatsapp" label="WhatsApp Link">
              <Input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="https://wa.me/..."
              />
            </Field>
          </div>

          <Button type="submit" loading={savingSocial}>
            Save Social Links
          </Button>
        </form>
      </FormSection>

      <FormSection
        title="Integrations Status (Read-Only)"
        description="Derived from environment variables on the server. Secret keys are never exposed."
        actions={
          <Badge variant="outline">
            <Lock className="size-3" aria-hidden="true" />
            <span>Env-managed</span>
          </Badge>
        }
      >
        <div className="divide-y divide-beige-300 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100">
          {integrations.map((item) => (
            <div
              key={item.key}
              className="flex flex-wrap items-start justify-between gap-4 p-4"
            >
              <div className="space-y-1">
                <p className="font-semibold text-ink-900">{item.label}</p>
                <p className="text-xs text-ink-600">{item.description}</p>
                <p className="font-mono text-[11px] text-ink-500">
                  Required env: {item.envHint}
                </p>
              </div>
              {item.configured ? (
                <Badge variant="success">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  <span>Configured</span>
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <XCircle className="size-3" aria-hidden="true" />
                  <span>Not configured</span>
                </Badge>
              )}
            </div>
          ))}
        </div>
      </FormSection>
    </div>
  );
}
